import { Clock } from "lucide-react";
import { useStoreSettings } from "@/store/settings";

export function StoreClosedBanner() {
  const { isOpen, ready } = useStoreSettings();
  if (!ready || isOpen) return null;
  return (
    <div role="status" className="border-b-2 border-primary bg-secondary px-4 py-2.5 text-center text-sm text-secondary-foreground">
      <Clock className="mr-2 inline h-4 w-4 align-[-2px]" />
      <strong className="font-display uppercase">Loja fechada</strong> — pedidos temporariamente indisponíveis. Você ainda pode conhecer nossos brownies.
    </div>
  );
}
