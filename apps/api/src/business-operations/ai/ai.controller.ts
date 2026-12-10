import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../kernel/authorization/require-permission.decorator';
import { AiService } from './ai.service';
import { PlanService } from '../../kernel/plans/plan.service';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { RequiresPlan } from '../../kernel/plans/plan-feature.decorator';

type Principal = { orgId?: string };

@UseGuards(JwtAuthGuard)
@RequiresPlan('business')
@Controller('business/ai')
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly plans: PlanService,
  ) {}

  /** Lets the UI show/hide the AI feature without exposing whether a key is set to non-members. */
  @Get('status')
  @RequirePermission('business-operations:invoice:read')
  async status(@CurrentUser() user: Principal) {
    // `allowed` = the org's plan includes AI drafts; the UI shows the button only when both hold.
    return { configured: await this.ai.isConfigured(user.orgId!), allowed: await this.plans.has(user.orgId!, 'aiInvoiceDrafts') };
  }

  @Post('invoices')
  @RequiresPlan('aiInvoiceDrafts')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequirePermission('business-operations:invoice:write')
  generateInvoice(@CurrentUser() user: Principal, @Body() dto: GenerateInvoiceDto) {
    return this.ai.generateInvoiceDraft(user.orgId!, dto);
  }
}
