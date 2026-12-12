import type { Creation, CreationInput, CreationPatch, User } from "../shared/schema";

/** AuthProvider hooks in here so any expired session sends the person back to sign in. */
export const hooks = { onUnauthorized: () => {} };

async function req<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, {
      method: init?.method,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
  } catch { throw new Error("Cannot reach the server. Is it running?"); }
  if (!r.ok) {
    if (r.status === 401 && !path.startsWith("/api/auth/")) hooks.onUnauthorized();
    const b = await r.json().catch(() => ({}));
    throw new Error(b.error ?? r.statusText);
  }
  return r.status === 204 ? (undefined as T) : r.json();
}

export const api = {
  me: () => req<User>("/api/auth/me"),
  signUp: (name: string, email: string, password: string) => req<User>("/api/auth/signup", { method: "POST", body: { name, email, password } }),
  signIn: (email: string, password: string) => req<User>("/api/auth/signin", { method: "POST", body: { email, password } }),
  signOut: () => req<void>("/api/auth/signout", { method: "POST" }),
  rename: (name: string) => req<User>("/api/auth/me", { method: "PATCH", body: { name } }),
  deleteAccount: () => req<void>("/api/auth/me", { method: "DELETE" }),
  list: () => req<Creation[]>("/api/creations"),
  create: (body: CreationInput) => req<Creation>("/api/creations", { method: "POST", body }),
  patch: (id: string, body: CreationPatch) => req<Creation>(`/api/creations/${id}`, { method: "PATCH", body }),
  remove: (id: string) => req<void>(`/api/creations/${id}`, { method: "DELETE" }),
};
