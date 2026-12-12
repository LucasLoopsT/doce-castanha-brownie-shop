import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Ícones de Natal no traço do site: contorno grosso na cor primária, preenchimento chapado e
 * cores vindas dos tokens. Tudo tem a classe `natal-only`: só aparece no tema de Natal.
 */
type P = SVGProps<SVGSVGElement>;
const base = { fill: "none", stroke: "var(--primary)", strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const svg = (name: string, vb: string, body: React.ReactNode) =>
  function Icon({ className, ...p }: P) {
    return <svg viewBox={vb} aria-hidden className={cn("natal-only pointer-events-none", className)} {...base} {...p} data-icon={name}>{body}</svg>;
  };

export const Tree = svg("tree", "0 0 48 56", <>
  <path d="M24 6 12 22h6L8 36h8L5 48h38L32 36h8L30 22h6Z" fill="var(--pine)" />
  <path d="M20 48h8v6h-8Z" fill="var(--secondary)" />
  <path d="m24 1 1.9 3.9 4.3.6-3.1 3 .7 4.2L24 10.7l-3.8 2 .7-4.2-3.1-3 4.3-.6Z" fill="var(--secondary)" strokeWidth={2} />
  <circle cx="19" cy="30" r="2" fill="var(--primary)" /><circle cx="29" cy="41" r="2" fill="var(--primary)" /><circle cx="26" cy="23" r="1.6" fill="var(--background)" />
</>);

export const SantaHat = svg("hat", "0 0 80 64", <>
  <path d="M10 50C14 22 34 6 58 8c-2 10 4 22 14 32Z" fill="var(--primary)" strokeWidth={3.5} />
  <rect x="5" y="42" width="70" height="16" rx="8" fill="var(--background)" strokeWidth={3.5} />
  <circle cx="62" cy="9" r="8" fill="var(--background)" strokeWidth={3.5} />
</>);

export const CandyCane = svg("cane", "0 0 32 56", <>
  <path d="M10 52V20a10 10 0 0 1 20 0" strokeWidth={9} stroke="var(--primary)" />
  <path d="M10 52V20a10 10 0 0 1 20 0" strokeWidth={4.5} stroke="var(--background)" strokeDasharray="5 6" />
</>);

export const Snowflake = svg("flake", "0 0 40 40", <path d="M20 3v34M5.3 11.5l29.4 17M5.3 28.5l29.4-17M15 6l5 4 5-4M15 34l5-4 5 4" />);

export const Ornament = svg("ornament", "0 0 36 48", <>
  <path d="M18 2v6" /><rect x="13" y="7" width="10" height="6" rx="1.5" fill="var(--secondary)" />
  <circle cx="18" cy="30" r="14" fill="var(--primary)" />
  <path d="M6 28c8-5 16-5 24 0M7 36c7-4 15-4 22 0" stroke="var(--background)" strokeWidth={2} />
</>);

/** Cordão de luzes: três cores se repetindo, pendurado no topo. */
export function Lights({ className }: { className?: string }) {
  const bulb = (x: number, fill: string) => <path key={x} d={`M${x} 9v4m-4 0h8l1.5 9a5.5 5.5 0 0 1-11 0Z`} fill={fill} />;
  return (
    <svg aria-hidden width="100%" height="28" className={cn("natal-only pointer-events-none", className)} {...base} strokeWidth={2}>
      <defs>
        <pattern id="luzes" width="132" height="28" patternUnits="userSpaceOnUse">
          <path d="M-2 5Q22 15 44 5T90 5T134 5" />
          {bulb(22, "var(--primary)")}{bulb(66, "var(--secondary)")}{bulb(110, "var(--background)")}
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#luzes)" stroke="none" />
    </svg>
  );
}

/** Neve acumulada no topo de uma imagem. */
export function SnowCap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 16" preserveAspectRatio="none" aria-hidden className={cn("natal-only pointer-events-none h-3 w-full", className)} {...base} strokeWidth={2} vectorEffect="non-scaling-stroke">
      <path d="M0 0h120v6c-6 0-6 8-12 8s-6-6-12-6-6 6-12 6-6-8-12-8-6 6-12 6-6-8-12-8-6 8-12 8-6-8-12-8Z" fill="var(--background)" />
    </svg>
  );
}

/** Chuva de neve de fundo (some com "reduzir movimento"). */
export function Snowfall() {
  return (
    <div aria-hidden className="natal-only snowfall pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 16 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 1.7) % 12}s`, animationDuration: `${9 + (i % 5) * 2}s`, width: 5 + (i % 3) * 2, height: 5 + (i % 3) * 2 }} />
      ))}
    </div>
  );
}
