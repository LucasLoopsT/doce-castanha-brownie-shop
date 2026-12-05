import logo from "../../assets/logo.png";
import mascote from "../../assets/dog.png";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return <img src={logo} alt="Doce Castanha — brownies artesanais" className={cn("h-14 w-auto mix-blend-multiply", className)} />;
}
export function Mascot({ className, alt = "Mascote da Doce Castanha" }: { className?: string; alt?: string }) {
  return <img src={mascote} alt={alt} className={cn("mix-blend-multiply", className)} />;
}
