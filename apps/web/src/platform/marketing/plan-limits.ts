/**
 * The numbers and features each plan includes, as the API enforces them in
 * apps/api/src/kernel/plans/plans.ts. The pricing page builds its copy from this file, and
 * apps/api/src/kernel/plans/plans-sync.spec.ts fails if the two ever disagree.
 *
 * Keep this file free of imports: the API test loads it directly.
 */

export type PlanKey = "free" | "team" | "business";

export type PlanFeatureKey =
  | "business"
  | "managerReviews"
  | "fullHistory"
  | "rolesAndPermissions"
  | "appAccess"
  | "auditLog"
  | "aiInvoiceDrafts";

export interface PlanLimits {
  people: number;
  /** null = unlimited */
  teams: number | null;
  /** Non-archived issues. null = unlimited */
  issues: number | null;
  /** null = unlimited */
  activeGoals: number | null;
}

/** How far back Free organizations can see check-ins and reviews. Older rows are kept. */
export const HISTORY_DAYS_ON_FREE = 90;

export const PLAN_LIMITS: Record<PlanKey, PlanLimits> = {
  free: { people: 5, teams: 2, issues: 250, activeGoals: 5 },
  team: { people: 15, teams: null, issues: null, activeGoals: null },
  business: { people: 50, teams: null, issues: null, activeGoals: null },
};

const TEAM_FEATURES: PlanFeatureKey[] = ["business", "managerReviews", "fullHistory"];

export const PLAN_FEATURES: Record<PlanKey, PlanFeatureKey[]> = {
  free: [],
  team: TEAM_FEATURES,
  business: [...TEAM_FEATURES, "rolesAndPermissions", "appAccess", "auditLog", "aiInvoiceDrafts"],
};
