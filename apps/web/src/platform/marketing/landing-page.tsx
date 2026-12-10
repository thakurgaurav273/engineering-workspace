"use client";

import Link from "next/link";
import { type ComponentType, Fragment, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Briefcase, Check, ClipboardCheck, FileText, LayoutGrid, ShieldCheck, Sparkles, SquareKanban, Target } from "lucide-react";
import { cn } from "@grovyn/utils";
import { brand } from "@/shared/lib/brand";
import { MOTION_CSS } from "./motion-css";
import { TYPE_CSS } from "./type-css";
import { delay, useInView, usePrefersReducedMotion, useScrollProgress, useSequence } from "./motion";
import { SiteHeader } from "./site-header";
import { HAS_DEMO, SIGN_IN, SIGN_UP } from "./site";
import { ButtonLink, CtaBand, HUES, type HueKey, INDIGO, SiteFooter, Stage, focusRing } from "./ui";
import {
  AccessPanel,
  AppWindow,
  CheckInFeed,
  GoalPanel,
  InvoicePreview,
  IssuesBoard,
  RecognitionFeed,
  ReviewPanel,
} from "./product-ui";

/**
 * Public marketing page shown at `/` to signed-out visitors (signed-in users get `HomeLanding`,
 * see app/(engineering)/page.tsx). Static - no API calls.
 *
 * Top to bottom: an indigo hero whose product window tilts flat as you scroll; a statement that
 * lights up word by word; a tabbed showcase where each Engineering module plays its own demo on
 * a colour-coded stage; the Business band; a bento of the three apps; a closing call to action.
 * Motion lives in ./motion and respects prefers-reduced-motion throughout.
 */

/* ---------------------------------------------------------------- page */

export function LandingPage() {
  return (
    // data-landing: hidden by a root-layout rule while a signed-in visitor is being sent to their app.
    <div data-landing className="mk-root min-h-screen overflow-x-clip bg-background text-foreground">
      <style>{MOTION_CSS + TYPE_CSS}</style>
      <SiteHeader variant="hero" />
      <main>
        <Hero />
        <Statement />
        <EngineeringShowcase />
        <BusinessBand />
        <AppsBento />
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}

/* ---------------------------------------------------------------- hero */

const HEADLINE = ["Know", "what", "your", "team", "shipped", "today."];

function Hero() {
  // Load sequence: words, then copy and buttons (CSS delays), then the window, then ENG-142 ships.
  const step = useSequence(true, [700, 2900]);
  const reduced = usePrefersReducedMotion();
  // The window starts tipped back and settles flat over the first ~450px of scroll.
  const [tilt, setTilt] = useState(0);
  useEffect(() => {
    if (reduced) {
      setTilt(1);
      return;
    }
    let raf = 0;
    const measure = () => {
      raf = 0;
      setTilt(Math.min(1, window.scrollY / 450));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return (
    <>
      <section className={cn(INDIGO, "relative px-5 pt-20 text-white md:pt-28")}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
        />
        <div className="relative mx-auto max-w-6xl">
          <h1 className="mk-display mk-hero max-w-[13ch]">
            {/* Real spaces between the words, so the heading reads as a sentence to search engines and screen readers. */}
            {HEADLINE.map((w, i) => (
              <Fragment key={w}>
                {i > 0 && " "}
                <span className="lp-word" style={delay(i * 70)}>
                  {w}
                </span>
              </Fragment>
            ))}
          </h1>
          <p className="lp-rise mk-lead mt-7 max-w-[54ch] text-white/80" style={delay(420)}>
            {brand.name} keeps daily check-ins, goals, reviews and an issue tracker in one workspace, with the
            proposals, invoices and payments for your clients right next door.
          </p>
          <div className="lp-rise mt-9 flex flex-wrap items-center gap-3" style={delay(520)}>
            <ButtonLink href={SIGN_UP} variant="white">
              Create an organization
            </ButtonLink>
            {/* The sign-in page carries the one-click demo login, so lead visitors there by name. */}
            <ButtonLink href={SIGN_IN} variant="outline-dark">
              {HAS_DEMO ? "Try the live demo" : "Sign in"}
            </ButtonLink>
          </div>
        </div>

        <div className="relative mx-auto mt-16 max-w-[1200px] translate-y-24 md:mt-20 md:translate-y-36">
          {/* Light pooling under the window. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-16 top-[10%] h-[80%] rounded-[50%] bg-[radial-gradient(ellipse_at_center,oklch(0.62_0.22_285/0.6),transparent_68%)] blur-2xl"
          />
          <div className="[perspective:1800px]">
            {step >= 1 ? (
              <div className="lp-rise">
                <div
                  className="origin-top will-change-transform"
                  style={{ transform: `rotateX(${(1 - tilt) * 16}deg) scale(${0.93 + 0.07 * tilt})` }}
                >
                  <AppWindow shipped={step >= 2} />
                </div>
              </div>
            ) : (
              <div className="h-[538px] md:h-[578px]" />
            )}
          </div>
        </div>
      </section>
      <div className="h-28 md:h-44" />
    </>
  );
}

/* ---------------------------------------------------------------- statement */

const STATEMENT =
  "Most teams find out what happened from standups, spreadsheets and status pings. " +
  `${brand.name} keeps the work, the people and the paperwork in one place, so the answer is already there when you look.`;

/** Each word lights up as the paragraph scrolls through the middle of the screen. */
function Statement() {
  const [ref, p] = useScrollProgress<HTMLParagraphElement>(0.9, 0.3);
  const words = STATEMENT.split(" ");
  const lit = p * words.length;
  return (
    <section className="px-5 pb-8 pt-4 md:pb-16">
      <div className="mx-auto max-w-6xl">
        <p ref={ref} className="mk-display mk-statement max-w-[38ch]">
          {words.map((w, i) => (
            <span
              key={i}
              className="transition-opacity duration-200"
              style={{ opacity: 0.18 + 0.82 * Math.max(0, Math.min(1, lit - i)) }}
            >
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- engineering showcase */

type Module = {
  key: string;
  name: string;
  icon: ComponentType<{ className?: string }>;
  hue: HueKey;
  blurb: string;
  Panel: ComponentType<{ play: boolean }>;
};

const MODULES: Module[] = [
  {
    key: "checkins",
    name: "Check-ins",
    icon: ClipboardCheck,
    hue: "emerald",
    blurb: "A two-minute daily update replaces the standup. Blockers show up the morning they happen.",
    Panel: CheckInFeed,
  },
  {
    key: "goals",
    name: "Goals",
    icon: Target,
    hue: "amber",
    blurb: "Link a goal to issues, and its progress moves as the work closes. Nobody types in a percentage.",
    Panel: GoalPanel,
  },
  {
    key: "issues",
    name: "Issues",
    icon: SquareKanban,
    hue: "indigo",
    blurb: "Teams, cycles and projects, with your own workflow states and labels.",
    Panel: IssuesBoard,
  },
  {
    key: "reviews",
    name: "Reviews",
    icon: FileText,
    hue: "rose",
    blurb: "Weekly self and manager reviews, written while the week is still fresh, with a manager rating.",
    Panel: ReviewPanel,
  },
  {
    key: "recognition",
    name: "Recognition",
    icon: Sparkles,
    hue: "violet",
    blurb: "Thank someone in front of the team. The feed and the leaderboard pick it up.",
    Panel: RecognitionFeed,
  },
];

const SLIDE_MS = 7000;

/**
 * Module tabs on the left drive a demo on the right. While nobody has clicked, the active tab's
 * progress line fills and the next module takes over; it pauses off-screen and on hover. A click
 * or an arrow key takes manual control. Reduced motion never auto-advances.
 */
function EngineeringShowcase() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hover, setHover] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.25, once: false });
  const [played, setPlayed] = useState(false);
  const reduced = usePrefersReducedMotion();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const running = auto && !reduced;

  useEffect(() => {
    if (inView) setPlayed(true);
  }, [inView]);

  const select = (i: number, focus = false) => {
    setActive(i);
    setAuto(false);
    if (focus) tabs.current[i]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const n = MODULES.length;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") select((active + 1) % n, true);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") select((active - 1 + n) % n, true);
    else return;
    e.preventDefault();
  };

  const m = MODULES[active];
  return (
    <section id="engineering" className="scroll-mt-16 px-5 py-20 [overflow-anchor:none] md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-[40rem]">
          <h2 className="mk-display mk-h2">
            Everything your engineering team runs on.
          </h2>
          <p className="mk-lead mt-4 text-foreground/75">
            Five modules that share the same people, teams and issues, so each one knows what the others know.{" "}
            <Link href="/product/engineering" className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
              See the Engineering app
            </Link>
          </p>
        </div>

        <div
          ref={ref}
          className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-10"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
        >
          <div
            role="tablist"
            aria-label="Engineering modules"
            onKeyDown={onKey}
            className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0"
          >
            {MODULES.map((mod, i) => {
              const on = i === active;
              const I = mod.icon;
              return (
                <button
                  key={mod.key}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${mod.key}`}
                  aria-selected={on}
                  aria-controls="engineering-panel"
                  tabIndex={on ? 0 : -1}
                  onClick={() => select(i)}
                  className={cn(
                    "group relative shrink-0 overflow-hidden rounded-xl border text-left transition-colors lg:w-full",
                    on ? "border-border bg-card shadow-sm" : "border-transparent hover:bg-accent/60",
                    focusRing,
                  )}
                >
                  <div className="flex items-center gap-3 px-3.5 py-3 lg:px-4 lg:py-3.5">
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors",
                        on ? HUES[mod.hue].chip : "bg-muted text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      <I className="h-4 w-4" />
                    </span>
                    <span className={cn("whitespace-nowrap t-0 font-semibold", !on && "text-foreground/70")}>{mod.name}</span>
                  </div>
                  {/* Always rendered so the open/close can animate its height. */}
                  <div
                    className={cn(
                      "hidden transition-[grid-template-rows] duration-300 ease-out lg:grid",
                      on ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <p aria-hidden={!on} className="overflow-hidden pl-[60px] pr-4 t-m1 text-foreground/75">
                      <span className="block pb-4">{mod.blurb}</span>
                    </p>
                  </div>
                  {on && running && (
                    <span
                      key={active}
                      className={cn("lp-progress absolute inset-x-0 bottom-0 h-0.5", HUES[mod.hue].bar)}
                      style={{
                        animationDuration: `${SLIDE_MS}ms`,
                        animationPlayState: inView && !hover ? "running" : "paused",
                      }}
                      onAnimationEnd={() => setActive((a) => (a + 1) % MODULES.length)}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div id="engineering-panel" role="tabpanel" aria-labelledby={`tab-${m.key}`}>
            <Stage hue={m.hue} className="min-h-[520px] transition-colors lg:min-h-[600px]">
              <p className="mb-4 t-m1 text-foreground/80 lg:hidden">{m.blurb}</p>
              <div key={m.key} className="lp-swap mx-auto max-w-[620px]">
                <m.Panel play={played} />
              </div>
            </Stage>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- business band */

function BusinessBand() {
  const [ref, seen] = useInView<HTMLDivElement>({ threshold: 0.25 });
  const points = [
    "Proposals, quotations and offer letters from your own templates",
    "GST-ready invoices as PDF, with your logo and tax details",
    "Part payments and outstanding balances per client",
  ];
  return (
    <section id="business" className="scroll-mt-16 bg-foreground px-5 py-20 text-background md:py-28">
      <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-24">
          <span className="inline-flex items-center gap-2 t-m1 font-semibold text-teal-400 dark:text-teal-700">
            <Briefcase className="h-4 w-4" /> Business
          </span>
          <h2 className="mk-display mk-h2 mt-3">
            Quote it, invoice it, get paid.
          </h2>
          <p className="mk-lead mt-5 max-w-[48ch] text-background/75">
            Every client keeps their proposals, quotations and invoices together, and each payment is recorded against the
            invoice it settles.{" "}
            <Link href="/product/business" className="font-medium text-background underline decoration-background/30 underline-offset-4 hover:decoration-background">
              See the Business app
            </Link>
          </p>
          <ul className="mt-7 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex gap-2.5 t-0 font-medium">
                <span className="mt-[2px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-teal-500 text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div ref={ref} className="min-w-0 text-foreground">
          <InvoicePreview play={seen} />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- apps bento */

function AppTile({
  hue,
  icon: I,
  name,
  items,
}: {
  hue: HueKey;
  icon: ComponentType<{ className?: string }>;
  name: string;
  items: string[];
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br to-transparent p-5", HUES[hue].stage)}>
      <div className="flex items-center gap-2.5">
        <span className={cn("grid h-8 w-8 place-items-center rounded-lg", HUES[hue].chip)}>
          <I className="h-4 w-4" />
        </span>
        <span className="t-0 font-semibold">{name}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {items.map((t) => (
          <span key={t} className="rounded-md border border-border/80 bg-card/80 px-2 py-1 t-m1 text-foreground/80">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function AppsBento() {
  const [ref, seen] = useInView<HTMLDivElement>({ threshold: 0.3 });
  return (
    <section id="apps" className="scroll-mt-16 px-5 py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-[40rem]">
          <h2 className="mk-display mk-h2">
            One sign-in. You decide who opens what.
          </h2>
          <p className="mk-lead mt-4 text-foreground/75">
            Invite people by email and choose which apps each of them can use. Everyone lands in the app they use most and
            switches from the same menu.{" "}
            <Link href="/pricing" className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
              Compare plans
            </Link>
          </p>
        </div>
        <div className="mt-12 grid gap-4 lg:grid-cols-5">
          <div ref={ref} className="lg:col-span-3">
            <Stage hue="sky" className="h-full">
              <AccessPanel play={seen} />
            </Stage>
          </div>
          <div className="grid gap-4 lg:col-span-2">
            <AppTile
              hue="indigo"
              icon={LayoutGrid}
              name="Engineering"
              items={["Check-ins", "Goals", "Issues", "Cycles", "Projects", "Reviews", "Recognition", "Leaderboard"]}
            />
            <AppTile
              hue="teal"
              icon={Briefcase}
              name="Business"
              items={["Clients", "Proposals", "Quotations", "Invoices", "Payments", "Offer letters", "Templates"]}
            />
            <AppTile hue="sky" icon={ShieldCheck} name="Admin" items={["Users", "Roles", "Permissions", "App access", "Audit log"]} />
          </div>
        </div>
      </div>
    </section>
  );
}
