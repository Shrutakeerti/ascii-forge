import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";
import type { Creation, CreationPatch, User } from "../shared/schema.js";

export type StoredUser = User & { salt: string; hash: string };

/** Everything the API needs from storage. Two implementations below. */
export interface Db {
  /** Returns false when the email is already taken. */
  createUser(u: StoredUser): Promise<boolean>;
  getUserById(id: string): Promise<StoredUser | undefined>;
  getUserByEmail(email: string): Promise<StoredUser | undefined>;
  renameUser(id: string, name: string): Promise<StoredUser | undefined>;
  /** Deletes the user and all of their creations. */
  deleteUser(id: string): Promise<void>;
  listCreations(userId: string): Promise<Creation[]>;
  addCreation(c: Creation): Promise<void>;
  patchCreation(userId: string, id: string, patch: CreationPatch): Promise<Creation | undefined>;
  deleteCreation(userId: string, id: string): Promise<boolean>;
}

export const DATA_DIR = path.resolve("data");

/* -------------------------------------------------------------------------- */
/* Local development: tiny JSON-file store (same behaviour as before).        */
/* -------------------------------------------------------------------------- */

class Store<T> {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private file: string) {}
  async read(): Promise<T[]> {
    try { return JSON.parse(await fs.readFile(this.file, "utf8")); } catch { return []; }
  }
  mutate<R>(fn: (all: T[]) => R): Promise<R> {
    const run = this.queue.then(async () => {
      const all = await this.read();
      const result = fn(all);
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      await fs.writeFile(this.file, JSON.stringify(all, null, 1));
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
}

function fileDb(): Db {
  const users = new Store<StoredUser>(path.join(DATA_DIR, "users.json"));
  const creations = new Store<Creation>(path.join(DATA_DIR, "creations.json"));
  return {
    createUser: (u) =>
      users.mutate((all) => {
        if (all.some((x) => x.email === u.email)) return false;
        all.push(u);
        return true;
      }),
    getUserById: async (id) => (await users.read()).find((x) => x.id === id),
    getUserByEmail: async (email) => (await users.read()).find((x) => x.email === email),
    renameUser: (id, name) =>
      users.mutate((all) => {
        const u = all.find((x) => x.id === id);
        if (u) u.name = name;
        return u;
      }),
    deleteUser: async (id) => {
      await users.mutate((all) => { const i = all.findIndex((x) => x.id === id); if (i >= 0) all.splice(i, 1); });
      await creations.mutate((all) => { for (let i = all.length - 1; i >= 0; i--) if (all[i]!.userId === id) all.splice(i, 1); });
    },
    listCreations: async (userId) => (await creations.read()).filter((c) => c.userId === userId),
    addCreation: (c) => creations.mutate((all) => { all.push(c); }),
    patchCreation: (userId, id, patch) =>
      creations.mutate((all) => {
        const c = all.find((x) => x.id === id && x.userId === userId);
        if (c) Object.assign(c, patch);
        return c;
      }),
    deleteCreation: (userId, id) =>
      creations.mutate((all) => {
        const i = all.findIndex((x) => x.id === id && x.userId === userId);
        if (i < 0) return false;
        all.splice(i, 1);
        return true;
      }),
  };
}

/* -------------------------------------------------------------------------- */
/* Production (Vercel): Upstash Redis. Each record is its own key, so         */
/* concurrent serverless instances never overwrite each other's data.         */
/*   user:{id}          -> StoredUser                                         */
/*   email:{email}      -> user id (SET NX keeps emails unique)               */
/*   creation:{id}      -> Creation                                           */
/*   ucr:{userId}       -> set of that user's creation ids                    */
/* -------------------------------------------------------------------------- */

function redisDb(redis: Redis): Db {
  const getCreation = async (userId: string, id: string) => {
    const c = await redis.get<Creation>(`creation:${id}`);
    return c && c.userId === userId ? c : undefined;
  };
  return {
    createUser: async (u) => {
      const claimed = await redis.set(`email:${u.email}`, u.id, { nx: true });
      if (!claimed) return false;
      await redis.set(`user:${u.id}`, u);
      return true;
    },
    getUserById: async (id) => (await redis.get<StoredUser>(`user:${id}`)) ?? undefined,
    getUserByEmail: async (email) => {
      const id = await redis.get<string>(`email:${email}`);
      return id ? (await redis.get<StoredUser>(`user:${id}`)) ?? undefined : undefined;
    },
    renameUser: async (id, name) => {
      const u = await redis.get<StoredUser>(`user:${id}`);
      if (!u) return undefined;
      u.name = name;
      await redis.set(`user:${id}`, u);
      return u;
    },
    deleteUser: async (id) => {
      const u = await redis.get<StoredUser>(`user:${id}`);
      const ids = await redis.smembers(`ucr:${id}`);
      const keys = [`user:${id}`, `ucr:${id}`, ...ids.map((c) => `creation:${c}`)];
      if (u) keys.push(`email:${u.email}`);
      await redis.del(...keys);
    },
    listCreations: async (userId) => {
      const ids = await redis.smembers(`ucr:${userId}`);
      if (!ids.length) return [];
      const rows = await redis.mget<(Creation | null)[]>(...ids.map((i) => `creation:${i}`));
      return rows.filter((c): c is Creation => !!c);
    },
    addCreation: async (c) => {
      await redis.set(`creation:${c.id}`, c);
      await redis.sadd(`ucr:${c.userId}`, c.id);
    },
    patchCreation: async (userId, id, patch) => {
      const c = await getCreation(userId, id);
      if (!c) return undefined;
      Object.assign(c, patch);
      await redis.set(`creation:${id}`, c);
      return c;
    },
    deleteCreation: async (userId, id) => {
      const c = await getCreation(userId, id);
      if (!c) return false;
      await redis.del(`creation:${id}`);
      await redis.srem(`ucr:${userId}`, id);
      return true;
    },
  };
}

/** Vercel's Upstash integration sets KV_REST_API_*; Upstash's own dashboard uses UPSTASH_REDIS_REST_*. */
function makeDb(): Db {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return redisDb(new Redis({ url, token }));
  if (process.env.VERCEL) throw new Error("No Redis database connected. Add Upstash Redis under Vercel > Storage.");
  return fileDb();
}

export const db = makeDb();
