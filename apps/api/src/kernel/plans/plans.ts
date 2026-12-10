import { Plan } from "@prisma/client";

/**
 * What each pricing plan allows. This is the source of truth the API enforces; the public
 * pricing page (apps/web/src/platform/marketing/pricing.ts) describes the same numbers, so
 * change both together. `null` = unlimited.
 */
export type PlanLimitKey = "people" | "teams" | "issues" | "activeGoals";

/** Features that are on or off per plan (as opposed to counted limits). */
export type PlanFeature =
  | "business" // Business app: clients, proposals, quotations, invoices, payments, offer letters, templates
  | "managerReviews" // manager reviews with ratings
  | "fullHistory" // check-in and review history older than HISTORY_DAYS_ON_FREE
  | "rolesAndPermissions" // custom roles and permission editing
  | "appAccess" // per-person application access
  | "auditLog"
  | "aiInvoiceDrafts";

export interface PlanDefinition {
  plan: Plan;
  name: string;
  limits: Record<PlanLimitKey, number | null>;
  features: PlanFeature[];
}

/** How far back Free organizations can see check-ins and reviews. Older rows are kept. */
export const HISTORY_DAYS_ON_FREE = 90;

const TEAM_FEATURES: PlanFeature[] = ["business", "managerReviews", "fullHistory"];

export const PLANS: Record<Plan, PlanDefinition> = {
  FREE: {
    plan: "FREE",
    name: "Free",
    limits: { people: 5, teams: 2, issues: 250, activeGoals: 5 },
    features: [],
  },
  TEAM: {
    plan: "TEAM",
    name: "Team",
    limits: { people: 15, teams: null, issues: null, activeGoals: null },
    features: TEAM_FEATURES,
  },
  BUSINESS: {
    plan: "BUSINESS",
    name: "Business",
    limits: { people: 50, teams: null, issues: null, activeGoals: null },
    features: [...TEAM_FEATURES, "rolesAndPermissions", "appAccess", "auditLog", "aiInvoiceDrafts"],
  },
};

const ORDER: Plan[] = ["FREE", "TEAM", "BUSINESS"];

/** The cheapest plan that includes a feature (for "Available on Team" messages). */
export function lowestPlanWith(feature: PlanFeature): Plan {
  return ORDER.find((p) => PLANS[p].features.includes(feature)) ?? "BUSINESS";
}

/** The cheapest plan whose limit is above `used` (for upgrade messages). */
export function lowestPlanAbove(key: PlanLimitKey, used: number): Plan {
  return (
    ORDER.find((p) => {
      const limit = PLANS[p].limits[key];
      return limit === null || limit > used;
    }) ?? "BUSINESS"
  );
}

export const LIMIT_LABELS: Record<PlanLimitKey, { one: string; many: string }> = {
  people: { one: "person", many: "people" },
  teams: { one: "team", many: "teams" },
  issues: { one: "issue", many: "issues" },
  activeGoals: { one: "active goal", many: "active goals" },
};

export const FEATURE_LABELS: Record<PlanFeature, string> = {
  business: "The Business app",
  managerReviews: "Manager reviews",
  fullHistory: "Full history",
  rolesAndPermissions: "Roles and permissions",
  appAccess: "Per-person app access",
  auditLog: "The audit log",
  aiInvoiceDrafts: "AI invoice drafts",
};
