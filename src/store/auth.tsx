import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// Autenticação DEMONSTRATIVA: sem segurança real. Substituir por API própria no futuro.
export const DEMO_CREDENTIALS = { email: "admin@docecastanha.com", password: "brownie123" };
const KEY = "dc:admin-session";

interface Ctx { isAdmin: boolean; ready: boolean; login: (e: string, p: string) => boolean; logout: () => void }
const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setIsAdmin(localStorage.getItem(KEY) === "1");
    setReady(true);
  }, []);
  const login = (e: string, p: string) => {
    const ok = e.trim().toLowerCase() === DEMO_CREDENTIALS.email && p === DEMO_CREDENTIALS.password;
    if (ok) { localStorage.setItem(KEY, "1"); setIsAdmin(true); }
    return ok;
  };
  const logout = () => { localStorage.removeItem(KEY); setIsAdmin(false); };
  return <AuthContext.Provider value={{ isAdmin, ready, login, logout }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
}
