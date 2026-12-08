import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isTheme, type ThemeValue } from "@/themes";

export interface StoreSettings { isOpen: boolean; theme: ThemeValue }
interface Ctx extends StoreSettings { ready: boolean; save: (patch: Partial<StoreSettings>) => Promise<void>; refresh: () => Promise<void> }

// Padrão seguro: loja fechada e tema padrão até o banco responder.
const FALLBACK: StoreSettings = { isOpen: false, theme: "padrao" };
const SettingsContext = createContext<Ctx | null>(null);

export async function fetchSettings(): Promise<StoreSettings> {
  const { data, error } = await supabase.from("store_settings").select("is_open, theme").eq("id", 1).single();
  if (error || !data) throw error ?? new Error("sem configurações");
  return { isOpen: data.is_open, theme: isTheme(data.theme) ? data.theme : "padrao" };
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(FALLBACK);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try { setSettings(await fetchSettings()); } catch { setSettings((s) => ({ ...s, theme: "padrao" })); }
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
    const channel = supabase
      .channel(`store-settings-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "store_settings" }, () => void refresh())
      .subscribe();
    // Reserva: se o tempo real cair, revalida a cada 60 s e ao voltar para a aba.
    const timer = setInterval(() => void refresh(), 60_000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => { void supabase.removeChannel(channel); clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [refresh]);

  useEffect(() => {
    document.documentElement.dataset["theme"] = settings.theme;
  }, [settings.theme]);

  const save = async (patch: Partial<StoreSettings>) => {
    const row: { is_open?: boolean; theme?: string } = {};
    if (patch.isOpen !== undefined) row.is_open = patch.isOpen;
    if (patch.theme !== undefined) row.theme = patch.theme;
    const { error } = await supabase.from("store_settings").update(row).eq("id", 1);
    if (error) throw error;
    await refresh();
  };

  return <SettingsContext.Provider value={{ ...settings, ready, save, refresh }}>{children}</SettingsContext.Provider>;
}

export function useStoreSettings() {
  const c = useContext(SettingsContext);
  if (!c) throw new Error("useStoreSettings fora do SettingsProvider");
  return c;
}
