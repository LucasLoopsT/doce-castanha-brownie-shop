import { useEffect, useState } from "react";
import { chamar } from "@/lib/auth-client";
import type { ThemeValue } from "@/themes";

interface Loja { isOpen: boolean; theme: ThemeValue }

/** Loja aberta/fechada e tema, pela API (painel). */
export function useAdminStore() {
  const [loja, setLoja] = useState<Loja>({ isOpen: false, theme: "padrao" });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    chamar<Loja>("/api/admin/loja", {}, true).then((l) => { setLoja(l); setReady(true); }).catch(() => undefined);
  }, []);
  const save = async (patch: Partial<Loja>) => {
    const l = await chamar<Loja>("/api/admin/loja", { method: "PUT", body: JSON.stringify(patch) }, true);
    setLoja(l);
    document.documentElement.dataset["theme"] = l.theme;
  };
  return { ...loja, ready, save };
}
