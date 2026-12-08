import { statusLabel } from "@/data/orderStatus";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  recebido: "bg-white text-primary border-primary",
  em_preparo: "bg-muted text-primary border-primary",
  pronto: "bg-secondary text-secondary-foreground border-secondary",
  concluido: "bg-primary text-primary-foreground border-primary",
  cancelado: "bg-background text-destructive border-destructive line-through",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn("inline-block border-2 px-2 py-0.5 font-display text-[11px] uppercase", TONE[status])}>{statusLabel(status)}</span>;
}
