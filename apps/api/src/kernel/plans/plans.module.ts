import { Global, Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { PlanService } from "./plan.service";
import { PlansController } from "./plans.controller";
import { PlanFeatureInterceptor } from "./plan-feature.interceptor";

/**
 * Pricing plans: limits, features and their enforcement. Global so any service can call
 * PlanService.assertCanAdd() before creating something that counts toward a limit.
 */
@Global()
@Module({
  controllers: [PlansController],
  providers: [PlanService, { provide: APP_INTERCEPTOR, useClass: PlanFeatureInterceptor }],
  exports: [PlanService],
})
export class PlansModule {}
