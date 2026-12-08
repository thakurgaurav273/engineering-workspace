"use client";

import { Fragment, useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { cn } from "@grovyn/utils";
import { COMPARISON, PLANS, PRICING_FAQ, YEARLY_DISCOUNT_LABEL, formatINR } from "./pricing";
import { mailto } from "./site";
import { ButtonLink, CtaBand, PageIntro, focusRing } from "./ui";

type Billing = "monthly" | "yearly";

export function PricingPage() {
  const [billing, setBilling] = useState<Billing>("yearly");
  return (
    <>
      <PageIntro
        hue="indigo"
        label="Pricing"
        title="Free for small teams. One flat price for your whole organization after that."
        lead="Plans are priced per organization, not per person, so adding a teammate never adds to the bill. Start free with up to 5 people, and move to a flat monthly price when you need the Business and Admin apps. Prices are in Indian rupees; GST is extra."
      />

      <section className="px-5 py-14 md:py-20">
        <div className="mx-auto max-w-6xl">
          <BillingToggle value={billing} onChange={setBilling} />
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {PLANS.map((p) => {
              const price = billing === "yearly" ? p.yearly : p.monthly;
              return (
                <div
                  key={p.key}
                  className={cn(
                    "relative flex flex-col rounded-2xl border bg-card p-6 md:p-7",
                    p.highlight
                      ? "border-primary shadow-[0_24px_60px_-28px_color-mix(in_oklab,var(--primary)_60%,transparent)] ring-1 ring-primary"
                      : "border-border",
                  )}
                >
                  {p.highlight && (
                    <span className="absolute -top-3 left-6 rounded-full bg-primary px-2.5 py-1 t-m1 font-semibold text-primary-foreground">
                      Recommended
                    </span>
                  )}
                  <h2 className="mk-display t-1">{p.name}</h2>
                  <p className="mt-1 t-m1 text-foreground/70">{p.tagline}</p>
                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span key={`${p.key}-${billing}`} className="lp-pop inline-block t-3 font-semibold tabular-nums">
                      {price === 0 ? "₹0" : formatINR(price)}
                    </span>
                    {price > 0 && <span className="t-m1 text-foreground/70">per month</span>}
                  </div>
                  <p className="mt-1 min-h-[3em] t-m1 text-foreground/60">
                    {price === 0 ? `Free forever, up to ${p.people} people` : `For up to ${p.people} people. ${billing === "yearly" ? `${formatINR(price * 12)} billed yearly` : "Billed monthly"}, plus GST`}
                  </p>
                  <ButtonLink href={p.cta.href} variant={p.highlight ? "primary" : "secondary"} className="mt-6 w-full">
                    {p.cta.label}
                  </ButtonLink>
                  <div className="mt-7 t-m1 font-semibold">{p.includesLabel}</div>
                  <ul className="mt-3 space-y-2.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5 t-m1">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.5} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-6 t-m1 text-foreground/70">
            More than 50 people?{" "}
            <a href={mailto("Plan for more than 50 people")} className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
              Email us
            </a>{" "}
            and we&apos;ll set up a plan for your size.
          </p>
        </div>
      </section>

      <section className="border-t border-border px-5 py-14 md:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="mk-display mk-h3">Compare plans</h2>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[640px] border-collapse t-m1">
              <thead>
                <tr className="bg-surface text-left">
                  <th className="w-[40%] px-5 py-3.5 font-medium text-foreground/70">Feature</th>
                  {PLANS.map((p) => (
                    <th key={p.key} className={cn("px-4 py-3.5 text-center font-semibold", p.highlight && "text-primary")}>
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((g) => (
                  <Fragment key={g.group}>
                    <tr>
                      <th colSpan={4} className="border-t border-border bg-surface/50 px-5 pb-2 pt-5 text-left t-m1 font-semibold">
                        {g.group}
                      </th>
                    </tr>
                    {g.rows.map((r) => (
                      <tr key={r.feature} className="border-t border-border/70">
                        <td className="px-5 py-3 text-foreground/85">{r.feature}</td>
                        {[r.free, r.team, r.business].map((v, i) => (
                          <td key={i} className="px-4 py-3 text-center">
                            {v === true ? (
                              <Check className="mx-auto h-4 w-4 text-primary" strokeWidth={2.5} aria-label="Included" />
                            ) : v === false ? (
                              <Minus className="mx-auto h-4 w-4 text-foreground/30" aria-label="Not included" />
                            ) : (
                              <span className="t-m1">{v}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-t border-border px-5 py-14 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <h2 className="mk-display mk-h3">Questions about pricing</h2>
          <div className="divide-y divide-border border-y border-border">
            {PRICING_FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary
                  className={cn(
                    "flex cursor-pointer list-none items-center justify-between gap-4 py-5 t-0 font-medium [&::-webkit-details-marker]:hidden",
                    focusRing,
                  )}
                >
                  {f.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-foreground/60 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="max-w-[62ch] pb-5 t-0 text-foreground/75">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="Start free. Upgrade when you need the Business app." />
    </>
  );
}

function BillingToggle({ value, onChange }: { value: Billing; onChange: (b: Billing) => void }) {
  return (
    <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-xl border border-border bg-surface p-1">
      {(["monthly", "yearly"] as const).map((b) => {
        const on = value === b;
        return (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(b)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 t-m1 font-medium transition-colors",
              on ? "bg-card text-foreground shadow-sm" : "text-foreground/60 hover:text-foreground",
              focusRing,
            )}
          >
            {b === "monthly" ? "Monthly" : "Yearly"}
            {b === "yearly" && (
              <span className="rounded-full bg-success/15 px-2 py-0.5 t-m1 font-semibold text-success">{YEARLY_DISCOUNT_LABEL}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
