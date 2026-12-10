import { ForbiddenException } from "@nestjs/common";
import { Plan } from "@prisma/client";
import {
  FEATURE_LABELS,
  LIMIT_LABELS,
  PLANS,
  PlanFeature,
  PlanLimitKey,
  lowestPlanAbove,
  lowestPlanWith,
} from "./plans";

/**
 * 403 when an action would go over the organization's plan limit. The filter forwards the
 * extra fields in `errors`, so the web app can show "5 of 5 people" and an upgrade link.
 */
export class PlanLimitException extends ForbiddenException {
  constructor(plan: Plan, key: PlanLimitKey, limit: number, used: number) {
    const label = LIMIT_LABELS[key];
    const upgradeTo = lowestPlanAbove(key, used);
    super({
      message: `Your ${PLANS[plan].name} plan includes up to ${limit} ${limit === 1 ? label.one : label.many}. Upgrade to ${PLANS[upgradeTo].name} to add more.`,
      code: "PLAN_LIMIT_REACHED",
      plan,
      limit: key,
      max: limit,
      used,
      upgradeTo,
    });
  }
}

/** 403 when the organization's plan doesn't include a feature. */
export class PlanFeatureException extends ForbiddenException {
  constructor(plan: Plan, feature: PlanFeature) {
    const upgradeTo = lowestPlanWith(feature);
    super({
      message: `${FEATURE_LABELS[feature]} is available on the ${PLANS[upgradeTo].name} plan and above.`,
      code: "PLAN_FEATURE_LOCKED",
      plan,
      feature,
      upgradeTo,
    });
  }
}
