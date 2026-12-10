import { cn } from "@/lib/utils";

export function CheckerStrip({ className, small }: { className?: string; small?: boolean }) {
  return <div aria-hidden className={cn(small ? "checker-sm h-3.5" : "checker h-7", "w-full", className)} />;
}

export function Marquee({ words }: { words: string[] }) {
  const row = [...words, ...words, ...words, ...words];
  return (
    <div className="overflow-hidden border-y-2 border-primary bg-secondary py-3 text-secondary-foreground">
      <div className="animate-marquee flex w-max gap-8 whitespace-nowrap font-display text-xl uppercase">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-8">{w}<span aria-hidden>✦</span></span>
        ))}
      </div>
    </div>
  );
}
