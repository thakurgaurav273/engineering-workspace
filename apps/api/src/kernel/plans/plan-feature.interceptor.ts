import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable, from, switchMap } from "rxjs";
import { PLAN_FEATURE_KEY } from "./plan-feature.decorator";
import type { PlanFeature } from "./plans";
import { PlanService } from "./plan.service";

/** Enforces @RequiresPlan(feature). Registered globally in PlansModule. */
@Injectable()
export class PlanFeatureInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly plans: PlanService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") return next.handle();
    const feature = this.reflector.getAllAndOverride<PlanFeature | undefined>(PLAN_FEATURE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!feature) return next.handle();

    const user = context.switchToHttp().getRequest().user as
      { orgId?: string; actingAsOrgId?: string } | undefined;
    if (!user?.orgId || user.actingAsOrgId) return next.handle();

    return from(this.plans.assertFeature(user.orgId, feature)).pipe(switchMap(() => next.handle()));
  }
}
