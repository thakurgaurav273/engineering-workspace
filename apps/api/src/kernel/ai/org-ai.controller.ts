import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "@/common/guards/jwt-auth.guard";
import { RolesGuard } from "@/common/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { CurrentUser, JwtPayload } from "@/common/decorators/current-user.decorator";
import { Audited } from "@/kernel/audit/audited.decorator";
import { OrgAiService } from "./org-ai.service";
import { ConnectAiKeyDto, SetAiModelDto, UpdateAiSettingsDto } from "./org-ai.dto";

/**
 * Settings -> AI. Owners and admins only, on every plan (the org pays its own provider).
 * Deliberately no @RequirePermission: managing AI keys can't be granted through a custom role.
 * Audit entries record the provider and model, never the key.
 */
@ApiTags("ai-settings")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("OWNER", "ADMIN")
@Controller("organizations/me/ai")
export class OrgAiController {
  constructor(private readonly ai: OrgAiService) {}

  @Get()
  @ApiOperation({ summary: "AI settings: switch, active provider, connected keys (hints only)" })
  settings(@CurrentUser() user: JwtPayload) {
    return this.ai.settings(user.orgId);
  }

  @Patch()
  @Audited("ai.settings.update", { targetType: "organization", fields: ["enabled", "provider"] })
  @ApiOperation({ summary: "Turn AI on/off or choose the provider AI features use" })
  update(@CurrentUser() user: JwtPayload, @Body() dto: UpdateAiSettingsDto) {
    return this.ai.update(user.orgId, dto);
  }

  @Put("providers/:provider")
  @Audited("ai.key.connect", { targetType: "ai-provider", target: "param:provider" })
  @ApiOperation({ summary: "Verify and save (encrypted) a provider key; returns its models" })
  connect(
    @CurrentUser() user: JwtPayload,
    @Param("provider") provider: string,
    @Body() dto: ConnectAiKeyDto,
  ) {
    return this.ai.connect(user.orgId, user.sub, provider, dto.apiKey);
  }

  @Get("providers/:provider/models")
  @ApiOperation({ summary: "Chat models the saved key can use" })
  models(@CurrentUser() user: JwtPayload, @Param("provider") provider: string) {
    return this.ai.models(user.orgId, provider);
  }

  @Patch("providers/:provider")
  @Audited("ai.model.update", {
    targetType: "ai-provider",
    target: "param:provider",
    fields: ["model"],
  })
  @ApiOperation({ summary: "Choose the model for a connected provider" })
  setModel(
    @CurrentUser() user: JwtPayload,
    @Param("provider") provider: string,
    @Body() dto: SetAiModelDto,
  ) {
    return this.ai.setModel(user.orgId, provider, dto.model);
  }

  @Delete("providers/:provider")
  @Audited("ai.key.remove", { targetType: "ai-provider", target: "param:provider" })
  @ApiOperation({ summary: "Delete a saved key" })
  remove(@CurrentUser() user: JwtPayload, @Param("provider") provider: string) {
    return this.ai.remove(user.orgId, provider);
  }

  @Post("test")
  @ApiOperation({ summary: "Send a tiny request through the AI features currently use" })
  test(@CurrentUser() user: JwtPayload) {
    return this.ai.test(user.orgId);
  }
}
