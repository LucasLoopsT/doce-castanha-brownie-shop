import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { StoreOpenToggle } from "@/components/admin/StoreOpenToggle";
import { fieldClass } from "@/components/brand/Field";
import { useAdminStore } from "@/store/admin-store";
import { isTheme, THEMES } from "@/themes";

export const Route = createFileRoute("/admin/loja")({
  head: () => ({ meta: [{ title: "Loja e tema — Painel Doce Castanha" }, { name: "description", content: "Funcionamento e tema da loja." }, { property: "og:title", content: "Loja e tema — Painel" }, { property: "og:description", content: "Funcionamento e tema da loja." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: StorePage,
});

function StorePage() {
  const { theme, ready, save } = useAdminStore();
  const [saving, setSaving] = useState(false);
  const change = async (v: string) => {
    if (!isTheme(v)) return;
    setSaving(true);
    try { await save({ theme: v }); toast.success("Tema aplicado na loja"); }
    catch { toast.error("Não foi possível salvar o tema"); }
    setSaving(false);
  };
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="font-display text-xs uppercase text-secondary">Configurações</p>
        <h1 className="text-4xl uppercase text-primary sm:text-5xl">Loja e tema</h1>
      </div>
      <StoreOpenToggle />
      <section className="border-2 border-primary bg-white p-5">
        <h2 className="text-xl uppercase text-primary">Tema da loja</h2>
        <p className="mt-1 text-sm text-muted-foreground">Muda as cores e detalhes do site para todos os visitantes em poucos minutos.</p>
        <label className="mt-4 block"><span className="sr-only">Tema da loja</span>
          <select className={fieldClass} value={theme} disabled={!ready || saving} onChange={(e) => void change(e.target.value)}>
            {THEMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs text-muted-foreground">Outros temas sazonais poderão ser adicionados futuramente.</p>
      </section>
    </div>
  );
}
