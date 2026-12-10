import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/shared/lib/api";
import { isAuthenticated } from "@/platform/auth/auth";
import { mailto } from "@/platform/marketing/site";

/**
 * The organization's pricing plan as the API reports it (GET /platform/plan). Limits and
 * features are enforced server-side (apps/api/src/kernel/plans); the web app only reads them to
 * disable buttons early and explain what an upgrade unlocks.
 */
export type PlanKey = "FREE" | "TEAM" | "BUSINESS";
export type PlanLimitKey = "people" | "teams" | "issues" | "activeGoals";
export type PlanFeature =
  | "business"
  | "managerReviews"
  | "fullHistory"
  | "rolesAndPermissions"
  | "appAccess"
  | "auditLog"
  | "aiInvoiceDrafts";

export interface PlanSummary {
  plan: PlanKey;
  name: string;
  billingCycle: "MONTHLY" | "YEARLY" | null;
  renewsAt: string | null;
  updatedAt: string | null;
  limits: Record<PlanLimitKey, number | null>;
  features: PlanFeature[];
  /** Days of check-in and review history shown, or null for all of it. */
  historyDays: number | null;
  usage: Record<PlanLimitKey, number>;
}

export const PLAN_NAMES: Record<PlanKey, string> = {
  FREE: "Free",
  TEAM: "Team",
  BUSINESS: "Business",
};

export const LIMIT_NOUNS: Record<PlanLimitKey, string> = {
  people: "people",
  teams: "teams",
  issues: "issues",
  activeGoals: "active goals",
};

export const PLAN_QUERY_KEY = ["platform", "plan"] as const;

export function usePlan() {
  return useQuery<PlanSummary>({
    queryKey: PLAN_QUERY_KEY,
    queryFn: () => api.get("/platform/plan"),
    enabled: isAuthenticated(),
    staleTime: 60_000,
  });
}

/** Refetch usage after anything that adds or removes a counted item. */
export function useRefreshPlan() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: PLAN_QUERY_KEY });
}

/** Has the plan room for one more of `key`? While loading, assume yes - the API is the guard. */
export function canAdd(plan: PlanSummary | undefined, key: PlanLimitKey): boolean {
  if (!plan) return true;
  const max = plan.limits[key];
  return max === null || plan.usage[key] < max;
}

export function hasFeature(plan: PlanSummary | undefined, feature: PlanFeature): boolean {
  return plan ? plan.features.includes(feature) : true;
}

/** One-line reason for a disabled "add" button. */
export function limitReason(plan: PlanSummary, key: PlanLimitKey): string {
  return `Your ${plan.name} plan includes up to ${plan.limits[key]} ${LIMIT_NOUNS[key]}. Upgrade to add more.`;
}

/** Upgrades are arranged by email for now (no in-app billing yet). */
export const upgradeHref = (to?: PlanKey) =>
  mailto(to ? `Upgrade to the ${PLAN_NAMES[to]} plan` : "Upgrade our plan");

/** The API's plan errors carry `code` in their details (see kernel/plans/plan.errors.ts). */
export function planErrorOf(error: unknown): { code: string; upgradeTo?: PlanKey } | null {
  if (!(error instanceof ApiError) || error.status !== 403) return null;
  const code = error.details?.code;
  if (code !== "PLAN_LIMIT_REACHED" && code !== "PLAN_FEATURE_LOCKED") return null;
  return { code, upgradeTo: error.details?.upgradeTo as PlanKey | undefined };
}

/**
 * Call at the start of an "add" action (New goal, Invite, …). When the plan has no room it
 * explains why with an Upgrade button and returns false, so the form never opens only to fail.
 */
export function checkLimit(plan: PlanSummary | undefined, key: PlanLimitKey): boolean {
  if (!plan || canAdd(plan, key)) return true;
  const next: PlanKey = plan.plan === "FREE" ? "TEAM" : "BUSINESS";
  toast.error(`You've reached your plan's ${LIMIT_NOUNS[key]} limit`, {
    description: limitReason(plan, key),
    action: { label: "Upgrade", onClick: () => window.open(upgradeHref(next), "_self") },
  });
  return false;
}
