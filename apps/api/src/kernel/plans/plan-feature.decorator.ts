import { SetMetadata } from "@nestjs/common";
import type { PlanFeature } from "./plans";

export const PLAN_FEATURE_KEY = "planFeature";

/**
 * Requires the caller's organization plan to include `feature`, on a controller class or a
 * single handler (the handler wins). Checked by PlanFeatureInterceptor, which runs after the
 * auth guards, so `request.user.orgId` is known. A super admin acting on another tenant is let
 * through, like everywhere else in the admin center.
 */
export const RequiresPlan = (feature: PlanFeature) => SetMetadata(PLAN_FEATURE_KEY, feature);
