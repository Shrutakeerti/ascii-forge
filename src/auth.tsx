import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "../shared/schema";
import { api, hooks } from "./api";

interface Ctx {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  rename: (name: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);
export const useAuth = () => { const c = useContext(AuthCtx); if (!c) throw new Error("AuthProvider missing"); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hooks.onUnauthorized = () => setUser(null);
    api.me().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (e: string, p: string) => setUser(await api.signIn(e, p)), []);
  const signUp = useCallback(async (n: string, e: string, p: string) => setUser(await api.signUp(n, e, p)), []);
  const signOut = useCallback(async () => { await api.signOut().catch(() => undefined); setUser(null); }, []);
  const rename = useCallback(async (n: string) => setUser(await api.rename(n)), []);
  const deleteAccount = useCallback(async () => { await api.deleteAccount(); setUser(null); }, []);

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, rename, deleteAccount }), [user, loading, signIn, signUp, signOut, rename, deleteAccount]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
