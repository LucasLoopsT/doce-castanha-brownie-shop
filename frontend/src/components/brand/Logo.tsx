import logo from "../../assets/logo.png";
import mascote from "../../assets/dog.png";
import mascote_perdido from "../../assets/dog-404.webp";
import mascote_feliz from "../../assets/dog-happy.webp";
import mascote_natal from "../../assets/dog-natal.png";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return <img src={logo} alt="Doce Castanha — brownies artesanais" className={cn("ink h-14 w-auto", className)} />;
}
export function Mascot({ className, version, alt = "Mascote da Doce Castanha" }: { className?: string; version?: string; alt?: string }) {
  return (
    version == "happy" ? (
      <img src={mascote_feliz} alt={alt} className={cn("ink", className)} />
     ) : version == "404" ? (
      <img src={mascote_perdido} alt={alt} className={cn("ink", className)} />
     ) : version == "natal" ? (
      <img src={mascote_natal} alt={alt} className={cn("ink", className)} />
     ) : (
      <img src={mascote} alt={alt} className={cn("ink", className)} />
     )
  );
}
