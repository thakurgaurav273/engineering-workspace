"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@grovyn/utils";
import { brand } from "@/shared/lib/brand";
import { BrandMark } from "@/shared/components/brand-mark";
import { NAV, SIGN_IN, SIGN_UP } from "./site";
import { INDIGO, INDIGO_INK, focusRing, focusRingOnDark } from "./ui";

/**
 * Marketing header. `hero` starts on the indigo hero (home) and turns into the normal bar once
 * you scroll; `solid` is the normal bar from the start (inner pages).
 */
export function SiteHeader({ variant = "solid" }: { variant?: "hero" | "solid" }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const light = variant === "solid" || scrolled || open;
  const link = light ? "text-foreground/70 hover:text-foreground" : "text-white/75 hover:text-white";
  const ring = light ? focusRing : focusRingOnDark;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        light ? "border-border bg-background/85 text-foreground backdrop-blur-xl" : cn(INDIGO, "border-white/10 text-white"),
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-5">
        <Link href="/" className={cn("flex items-center gap-2 rounded-md", ring)}>
          <BrandMark name={brand.name} src={brand.logoUrl} className={cn("h-7 w-7", !light && "ring-1 ring-white/20")} />
          <span className="t-0 font-semibold">{brand.name}</span>
        </Link>
        <nav aria-label="Main" className="hidden gap-6 t-m1 md:flex">
          {NAV.map((n) => {
            const current = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={current ? "page" : undefined}
                className={cn("rounded-sm", link, current && (light ? "font-medium text-foreground" : "text-white"), ring)}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link href={SIGN_IN} className={cn("whitespace-nowrap rounded-md px-3 py-1.5 t-m1", link, ring)}>
            Sign in
          </Link>
          <Link
            href={SIGN_UP}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 t-m1 font-semibold transition-colors",
              light ? "bg-primary text-primary-foreground hover:opacity-90" : cn("bg-white hover:bg-white/90", INDIGO_INK),
              ring,
            )}
          >
            <span className="sm:hidden">Sign up</span>
            <span className="hidden sm:inline">Create an organization</span>
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
            className={cn("-mr-1.5 ml-1 grid h-9 w-9 place-items-center rounded-md md:hidden", link, ring)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="lp-rise border-t border-border px-5 pb-5 pt-2 md:hidden">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname === n.href ? "page" : undefined}
              className={cn("block rounded-md px-2 py-3 t-0 font-medium", pathname === n.href ? "text-foreground" : "text-foreground/75", focusRing)}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
