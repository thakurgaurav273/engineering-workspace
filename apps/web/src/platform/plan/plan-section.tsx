"use client";

import Link from "next/link";
import { Card, CardHeader, Skeleton } from "@grovyn/ui/primitives";
import { fmtDateFull } from "@grovyn/utils";
import {
  LIMIT_NOUNS,
  PLAN_NAMES,
  upgradeHref,
  usePlan,
  type PlanFeature,
  type PlanKey,
  type PlanLimitKey,
} from "./plan";

const FEATURE_ROWS: { feature: PlanFeature; label: string }[] = [
  { feature: "business", label: "Business app (clients, quotations, invoices, offer letters)" },
  { feature: "managerReviews", label: "Manager reviews with ratings" },
  { feature: "fullHistory", label: "Full check-in and review history" },
  { feature: "rolesAndPermissions", label: "Custom roles and permissions" },
  { feature: "appAccess", label: "Per-person app access" },
  { feature: "aiInvoiceDrafts", label: "AI invoice drafts" },
  { feature: "auditLog", label: "Audit log" },
];

const LIMIT_ORDER: PlanLimitKey[] = ["people", "teams", "issues", "activeGoals"];

/** Settings -> Plan and usage: the org's plan, how much of each limit it uses, what's locked. */
export function PlanSection() {
  const { data: plan } = usePlan();

  if (!plan) {
    return (
      <Card>
        <div className="space-y-3 p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-16 w-full" />
        </div>
      </Card>
    );
  }

  const next: PlanKey | null =
    plan.plan === "FREE" ? "TEAM" : plan.plan === "TEAM" ? "BUSINESS" : null;

  return (
    <Card>
      <CardHeader
        title="Plan and usage"
        subtitle="One price for the whole organization. Upgrades are arranged by email and invoiced."
      />
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface/50 px-4 py-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Current plan
            </div>
            <div className="mt-0.5 text-[16px] font-semibold tracking-tight">{plan.name}</div>
            <div className="text-[12px] text-muted-foreground">
              {plan.billingCycle
                ? `Billed ${plan.billingCycle === "YEARLY" ? "yearly" : "monthly"}`
                : "Free forever"}
              {plan.renewsAt ? ` · renews ${fmtDateFull(plan.renewsAt)}` : ""}
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href="/pricing"
              className="rounded-md border border-border px-3 py-1.5 text-[12.5px] font-medium hover:bg-accent"
            >
              Compare plans
            </Link>
            {next && (
              <a
                href={upgradeHref(next)}
                className="rounded-md bg-foreground px-3 py-1.5 text-[12.5px] font-semibold text-background hover:opacity-90"
              >
                Upgrade to {PLAN_NAMES[next]}
              </a>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {LIMIT_ORDER.map((key) => {
            const used = plan.usage[key];
            const max = plan.limits[key];
            const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 0;
            const full = max !== null && used >= max;
            return (
              <div key={key}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="font-medium capitalize">{LIMIT_NOUNS[key]}</span>
                  <span
                    className={`font-mono-num ${full ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}
                  >
                    {used} {max === null ? "· unlimited" : `of ${max}`}
                  </span>
                </div>
                {max !== null && (
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-accent">
                    <div
                      className={`h-full rounded-full ${full ? "bg-rose-500" : pct >= 80 ? "bg-amber-500" : "bg-foreground/70"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
          {plan.usage.people > 0 && (
            <p className="text-[11.5px] text-muted-foreground">
              People counts everyone who can sign in plus pending invitations. Archived teams,
              issues and goals don't count.
            </p>
          )}
        </div>

        <div className="border-t border-border pt-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Included
          </div>
          <ul className="mt-2 space-y-1.5">
            {FEATURE_ROWS.map(({ feature, label }) => {
              const on = plan.features.includes(feature);
              return (
                <li key={feature} className="flex items-center gap-2 text-[13px]">
                  <span
                    className={
                      on ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground/60"
                    }
                  >
                    {on ? "✓" : "–"}
                  </span>
                  <span className={on ? "" : "text-muted-foreground"}>{label}</span>
                </li>
              );
            })}
          </ul>
          {plan.historyDays !== null && (
            <p className="mt-3 text-[11.5px] text-muted-foreground">
              Check-ins and reviews older than {plan.historyDays} days are kept and come back when
              you upgrade.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
