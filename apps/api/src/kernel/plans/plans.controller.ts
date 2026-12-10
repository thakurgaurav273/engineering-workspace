import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "@/common/guards/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators/current-user.decorator";
import { PlanService } from "./plan.service";

/** The caller's organization plan, its limits, features and current usage. */
@UseGuards(JwtAuthGuard)
@Controller("platform/plan")
export class PlansController {
  constructor(private readonly plans: PlanService) {}

  @Get()
  current(@CurrentUser() user: { orgId: string }) {
    return this.plans.summary(user.orgId);
  }
}
