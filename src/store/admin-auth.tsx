import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AdminState = { status: "loading" } | { status: "signed-out" } | { status: "not-admin"; email: string } | { status: "admin"; email: string };

async function resolve(session: Session | null): Promise<AdminState> {
  if (!session) return { status: "signed-out" };
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin").maybeSingle();
  const email = session.user.email ?? "";
  return data ? { status: "admin", email } : { status: "not-admin", email };
}

/** Sessão do Cloud + papel de administrador (o banco aplica as mesmas regras em cada operação). */
export function useAdmin(): AdminState {
  const [state, setState] = useState<AdminState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => { void resolve(session).then((s) => alive && setState(s)); }, 0);
    });
    void supabase.auth.getSession().then(({ data }) => resolve(data.session)).then((s) => alive && setState(s));
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  return state;
}
