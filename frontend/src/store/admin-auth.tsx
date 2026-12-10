import { useEffect, useState } from "react";
import { quemSou, SESSAO_EXPIRADA } from "@/lib/auth-client";

export type AdminState = { status: "loading" } | { status: "signed-out" } | { status: "admin"; email: string };

/** Sessão do painel: confere o token na API (que protege cada operação). */
export function useAdmin(): AdminState {
  const [state, setState] = useState<AdminState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    const out = () => alive && setState({ status: "signed-out" });
    window.addEventListener(SESSAO_EXPIRADA, out);
    quemSou().then((u) => alive && setState({ status: "admin", email: u.email }), out);
    return () => { alive = false; window.removeEventListener(SESSAO_EXPIRADA, out); };
  }, []);
  return state;
}
