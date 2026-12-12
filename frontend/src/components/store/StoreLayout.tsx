import type { ReactNode } from "react";
import { Snowfall } from "@/components/brand/Christmas";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { StoreClosedBanner } from "./StoreClosedBanner";

export function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Snowfall />
      <SiteHeader />
      <StoreClosedBanner />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
