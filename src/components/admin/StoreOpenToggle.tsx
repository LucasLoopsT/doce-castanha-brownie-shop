import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/store/settings";

export function StoreOpenToggle() {
  const { isOpen, ready, save } = useStoreSettings();
  const [saving, setSaving] = useState(false);
  const toggle = async (v: boolean) => {
    setSaving(true);
    try { await save({ isOpen: v }); toast.success(v ? "Loja aberta para pedidos" : "Loja fechada para pedidos"); }
    catch { toast.error("Não foi possível salvar. Tente novamente."); }
    setSaving(false);
  };
  return (
    <section className={cn("border-2 p-5", isOpen ? "border-primary bg-primary text-primary-foreground" : "border-secondary bg-secondary text-secondary-foreground")}>
      <label className="flex items-center justify-between gap-4">
        <span className="font-display text-lg uppercase">Loja aberta para pedidos</span>
        <span className="flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <Switch checked={isOpen} disabled={!ready || saving} onCheckedChange={(v) => void toggle(v)} className="data-[state=checked]:bg-background data-[state=unchecked]:bg-background/40" />
        </span>
      </label>
      <p className="mt-2 text-sm" role="status">
        {!ready ? "Carregando…" : isOpen ? "● Loja aberta — aceitando pedidos." : "● Loja fechada — pedidos temporariamente indisponíveis."}
      </p>
    </section>
  );
}
