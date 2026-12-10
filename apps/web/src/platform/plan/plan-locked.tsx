"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { iconFor, type ApplicationManifest } from "@/platform/registry/app-registry";
import { PLAN_NAMES, upgradeHref, usePlan } from "./plan";

/**
 * Full-page notice for a route that belongs to an app the organization's plan doesn't include
 * (e.g. /business on Free). Shown by ApplicationProvider instead of the app, so nobody lands on
 * a page full of "not on your plan" errors.
 */
export function PlanLockedScreen({ app }: { app: ApplicationManifest }) {
  const { data: plan } = usePlan();
  const to = app.lockedByPlan?.upgradeTo ?? "TEAM";
  const Icon = iconFor(app.icon);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-accent text-foreground">
          <Icon className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold tracking-tight">
          {app.name} is on the {PLAN_NAMES[to]} plan
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          {plan ? `Your organization is on the ${plan.name} plan. ` : ""}
          Upgrade to {PLAN_NAMES[to]} to use {app.name}. Nothing you already have changes.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <a
            href={upgradeHref(to)}
            className="inline-flex items-center justify-center rounded-md bg-foreground px-4 py-2 text-[13px] font-semibold text-background hover:opacity-90"
          >
            Upgrade to {PLAN_NAMES[to]}
          </a>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-[13px] font-medium hover:bg-accent"
          >
            Compare plans
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md px-4 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            Back to your workspace
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Small "Team plan" pill with a lock, for buttons, cards and menu items. */
export function PlanBadge({ plan }: { plan: keyof typeof PLAN_NAMES }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">
      <Lock className="h-2.5 w-2.5" />
      {PLAN_NAMES[plan]}
    </span>
  );
}

/**
 * One line under check-in and review lists on plans with limited history, so an empty past
 * doesn't look like lost data.
 */
export function HistoryNotice({ what }: { what: string }) {
  const { data: plan } = usePlan();
  if (!plan || plan.historyDays === null) return null;
  return (
    <p className="mt-4 text-center text-[11.5px] text-muted-foreground">
      Showing {what} from the last {plan.historyDays} days. Older ones are kept and come back when
      you{" "}
      <a href={upgradeHref("TEAM")} className="underline underline-offset-2 hover:text-foreground">
        upgrade
      </a>
      .
    </p>
  );
}
