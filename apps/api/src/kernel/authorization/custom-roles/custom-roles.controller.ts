import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "@/common/guards/jwt-auth.guard";
import { RolesGuard } from "@/common/guards/roles.guard";
import { Roles } from "@/common/decorators/roles.decorator";
import { CurrentUser, JwtPayload } from "@/common/decorators/current-user.decorator";
import { Audited } from "@/kernel/audit/audited.decorator";
import { RequiresPlan } from "@/kernel/plans/plan-feature.decorator";
import { CustomRolesService } from "./custom-roles.service";
import { CreateCustomRoleDto, SetRoleMembersDto, UpdateCustomRoleDto } from "./custom-roles.dto";

/**
 * An organization's custom roles (Business plan). Owners and admins manage them; anyone can
 * read what their own roles grant (`/mine`), which the web app uses to show the right buttons.
 * Reading the list works on every plan so a downgraded org still sees its roles.
 *
 * Deliberately no @RequirePermission here: managing roles must never be grantable by a role.
 */
@ApiTags("roles")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("organizations/me/roles")
export class CustomRolesController {
  constructor(private readonly roles: CustomRolesService) {}

  @Get("mine")
  @ApiOperation({ summary: "The custom roles I hold and the permissions they grant" })
  mine(@CurrentUser() user: JwtPayload) {
    return this.roles.mine(user.sub, user.orgId);
  }

  @Get("catalog")
  @Roles("OWNER", "ADMIN")
  @ApiOperation({ summary: "Permissions a custom role can grant" })
  catalog() {
    return this.roles.catalog();
  }

  @Get()
  @Roles("OWNER", "ADMIN")
  @ApiOperation({ summary: "List custom roles" })
  list(@CurrentUser() user: JwtPayload) {
    return this.roles.list(user.orgId);
  }

  @Post()
  @Roles("OWNER", "ADMIN")
  @RequiresPlan("rolesAndPermissions")
  @Audited("role.create", { targetType: "role", target: "result", fields: ["name", "permissions"] })
  @ApiOperation({ summary: "Create a custom role" })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateCustomRoleDto) {
    return this.roles.create(user.orgId, dto);
  }

  @Patch(":id")
  @Roles("OWNER", "ADMIN")
  @RequiresPlan("rolesAndPermissions")
  @Audited("role.update", { targetType: "role", fields: ["name", "permissions"] })
  @ApiOperation({ summary: "Rename a custom role or change what it grants" })
  update(
    @CurrentUser() user: JwtPayload,
    @Param("id") id: string,
    @Body() dto: UpdateCustomRoleDto,
  ) {
    return this.roles.update(user.orgId, id, dto);
  }

  @Put(":id/members")
  @Roles("OWNER", "ADMIN")
  @RequiresPlan("rolesAndPermissions")
  @Audited("role.members.set", { targetType: "role", fields: ["userIds"] })
  @ApiOperation({ summary: "Set who holds a custom role" })
  setMembers(
    @CurrentUser() user: JwtPayload,
    @Param("id") id: string,
    @Body() dto: SetRoleMembersDto,
  ) {
    return this.roles.setMembers(user.orgId, id, dto.userIds);
  }

  @Delete(":id")
  @Roles("OWNER", "ADMIN")
  @RequiresPlan("rolesAndPermissions")
  @Audited("role.delete", { targetType: "role" })
  @ApiOperation({ summary: "Delete a custom role" })
  remove(@CurrentUser() user: JwtPayload, @Param("id") id: string) {
    return this.roles.remove(user.orgId, id);
  }
}
