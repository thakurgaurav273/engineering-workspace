import type { ReactNode } from "react";
import { marketingFontVars } from "@/platform/marketing/fonts";
import { MOTION_CSS } from "@/platform/marketing/motion-css";
import { TYPE_CSS } from "@/platform/marketing/type-css";
import { SiteHeader } from "@/platform/marketing/site-header";
import { SiteFooter } from "@/platform/marketing/ui";

/**
 * Shell for the public inner pages (product, pricing, security, company, legal). These routes are
 * listed in MARKETING_PATHS, so <Providers> renders them on the server for search engines.
 * The home page (`/`) lives in app/(engineering)/page.tsx and brings its own hero header.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${marketingFontVars} mk-root min-h-screen overflow-x-clip bg-background text-foreground`}>
      <style>{MOTION_CSS + TYPE_CSS}</style>
      <SiteHeader variant="solid" />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
