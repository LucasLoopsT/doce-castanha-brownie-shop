import logo from "@/assets/doce-castanha-logo.png.asset.json";
import mascote from "@/assets/mascote.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return <img src={logo.url} alt="Doce Castanha — brownies artesanais" className={cn("h-14 w-auto mix-blend-multiply", className)} />;
}
export function Mascot({ className, alt = "Mascote da Doce Castanha" }: { className?: string; alt?: string }) {
  return <img src={mascote.url} alt={alt} className={cn("mix-blend-multiply", className)} />;
}
