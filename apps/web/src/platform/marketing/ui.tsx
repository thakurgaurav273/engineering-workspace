import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@grovyn/utils";
import { brand } from "@/shared/lib/brand";
import { BrandMark } from "@/shared/components/brand-mark";
import { FOOTER_COLUMNS, SIGN_IN, SIGN_UP, site } from "./site";

/**
 * Building blocks shared by every marketing page. No hooks and no "use client", so server pages
 * (security, legal, about) and client pages (home, product, pricing) can both use them.
 */

/** Deep brand indigo for hero and closing bands - fixed, so both themes share it. */
export const INDIGO = "bg-[oklch(0.25_0.11_277)]";
export const INDIGO_INK = "text-[oklch(0.3_0.14_277)]";

export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
export const focusRingOnDark =
  "outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[oklch(0.25_0.11_277)]";

/* ---------------------------------------------------------------- colour per module */

type Hue = { chip: string; stage: string; wash: string; text: string; bar: string };
export const HUES = {
  emerald: {
    chip: "bg-emerald-500 text-white",
    stage: "from-emerald-400/40 via-emerald-300/10",
    wash: "from-emerald-400/20",
    text: "text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
  amber: {
    chip: "bg-amber-500 text-white",
    stage: "from-amber-400/45 via-amber-300/10",
    wash: "from-amber-400/20",
    text: "text-amber-600 dark:text-amber-400",
    bar: "bg-amber-500",
  },
  indigo: {
    chip: "bg-indigo-500 text-white",
    stage: "from-indigo-400/45 via-indigo-300/10",
    wash: "from-indigo-400/25",
    text: "text-indigo-600 dark:text-indigo-400",
    bar: "bg-indigo-500",
  },
  rose: {
    chip: "bg-rose-500 text-white",
    stage: "from-rose-400/40 via-rose-300/10",
    wash: "from-rose-400/20",
    text: "text-rose-600 dark:text-rose-400",
    bar: "bg-rose-500",
  },
  violet: {
    chip: "bg-violet-500 text-white",
    stage: "from-violet-400/45 via-violet-300/10",
    wash: "from-violet-400/20",
    text: "text-violet-600 dark:text-violet-400",
    bar: "bg-violet-500",
  },
  teal: {
    chip: "bg-teal-500 text-white",
    stage: "from-teal-400/40 via-teal-300/10",
    wash: "from-teal-400/20",
    text: "text-teal-600 dark:text-teal-400",
    bar: "bg-teal-500",
  },
  sky: {
    chip: "bg-sky-500 text-white",
    stage: "from-sky-400/40 via-sky-300/10",
    wash: "from-sky-400/20",
    text: "text-sky-600 dark:text-sky-400",
    bar: "bg-sky-500",
  },
} satisfies Record<string, Hue>;
export type HueKey = keyof typeof HUES;

const DOTS =
  "pointer-events-none absolute inset-0 text-foreground/15 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:18px_18px]";

/** A colour-washed backdrop with a faint dot grid that product pictures sit on. */
export function Stage({ hue, children, className }: { hue: HueKey; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br to-transparent p-4 sm:p-6 md:p-10",
        HUES[hue].stage,
        className,
      )}
    >
      <div aria-hidden className={cn(DOTS, "[mask-image:linear-gradient(to_bottom_right,black,transparent_60%)]")} />
      <div className="relative">{children}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- links and buttons */

type Variant = "primary" | "secondary" | "white" | "outline-dark";
const VARIANTS: Record<Variant, string> = {
  primary: cn("bg-primary font-semibold text-primary-foreground shadow-sm hover:opacity-90", focusRing),
  secondary: cn("border border-border font-medium hover:bg-accent", focusRing),
  white: cn("bg-white font-semibold shadow-lg shadow-black/25 hover:-translate-y-0.5", INDIGO_INK, focusRingOnDark),
  "outline-dark": cn("border border-white/30 font-medium text-white hover:bg-white/10", focusRingOnDark),
};

/** A button-styled link; internal paths use next/link, anything else (mailto:) a plain anchor. */
export function ButtonLink({
  href,
  variant = "primary",
  size = "lg",
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: "md" | "lg";
  className?: string;
  children: ReactNode;
}) {
  const cls = cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md transition-all",
    size === "lg" ? "px-5 py-3 t-0" : "px-3.5 py-2 t-m1",
    VARIANTS[variant],
    className,
  );
  return href.startsWith("/") ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {children}
    </a>
  );
}

/* ---------------------------------------------------------------- page sections */

/** The opening of an inner page: a tinted wash, a large left-aligned title and a lead. */
export function PageIntro({
  title,
  lead,
  hue = "indigo",
  label,
  children,
}: {
  title: string;
  lead: string;
  hue?: HueKey;
  label?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border px-5 pb-16 pt-16 md:pb-24 md:pt-24">
      <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-gradient-to-b to-transparent", HUES[hue].wash)} />
      <div aria-hidden className={cn(DOTS, "[mask-image:radial-gradient(ellipse_60%_80%_at_0%_0%,black,transparent)]")} />
      <div className="relative mx-auto max-w-6xl">
        {label && <div className={cn("lp-rise mb-4 t-m1 font-semibold", HUES[hue].text)}>{label}</div>}
        <h1 className="lp-rise mk-display mk-h1 max-w-[18ch]">
          {title}
        </h1>
        <p className="lp-rise mk-lead mt-6 max-w-[58ch] text-foreground/75" style={{ animationDelay: "120ms" }}>
          {lead}
        </p>
        {children && (
          <div className="lp-rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "220ms" }}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export function SectionHeading({ title, lead, className }: { title: string; lead?: string; className?: string }) {
  return (
    <div className={cn("max-w-[40rem]", className)}>
      <h2 className="mk-display mk-h2">{title}</h2>
      {lead && <p className="mk-lead mt-4 text-foreground/75">{lead}</p>}
    </div>
  );
}

/** Closing call to action on the indigo band. */
export function CtaBand({
  title = "Bring your team into one workspace.",
  lead = "Create your organization, invite people by email, and start with tomorrow's check-ins.",
}: {
  title?: string;
  lead?: string;
}) {
  return (
    <section className={cn(INDIGO, "relative overflow-hidden px-5 py-24 text-white md:py-32")}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_60%_80%_at_100%_100%,black,transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -right-20 h-[420px] w-[620px] rounded-full bg-[radial-gradient(ellipse_at_center,oklch(0.62_0.22_285/0.55),transparent_70%)] blur-2xl"
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 md:flex-row md:items-end">
        <div>
          <h2 className="mk-display mk-h1 max-w-[15ch]">{title}</h2>
          <p className="mk-lead mt-5 max-w-[48ch] text-white/80">{lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={SIGN_UP} variant="white">
            Create an organization
          </ButtonLink>
          <ButtonLink href={SIGN_IN} variant="outline-dark">
            Sign in
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border px-5">
      <div className="mx-auto grid max-w-6xl gap-10 py-14 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <Link href="/" className={cn("inline-flex items-center gap-2 rounded-md", focusRing)}>
            <BrandMark name={brand.name} src={brand.logoUrl} className="h-7 w-7" />
            <span className="t-0 font-semibold">{brand.name}</span>
          </Link>
          <p className="mt-4 max-w-[36ch] t-m1 text-foreground/70">
            Check-ins, goals, issues, reviews and recognition for your team, with invoicing for your clients.
          </p>
          <a href={`mailto:${site.email}`} className="mt-4 inline-block t-m1 font-medium text-foreground/80 hover:text-foreground">
            {site.email}
          </a>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <div className="t-m1 font-semibold">{col.title}</div>
            <ul className="mt-3 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="t-m1 text-foreground/70 hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-border py-6 t-m1 text-foreground/60 sm:flex-row sm:justify-between">
        <span>
          © {new Date().getFullYear()} {site.company}. {brand.name} is built in {site.location}.
        </span>
        <span>Prices in INR. GST extra.</span>
      </div>
    </footer>
  );
}

/** Structured data for search engines. `<` is escaped so content can never close the tag. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
