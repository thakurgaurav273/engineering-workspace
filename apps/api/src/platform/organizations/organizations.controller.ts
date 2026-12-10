import { Controller, Get, Patch, Post, Body, HttpCode, HttpStatus, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { UpdateOrganizationDto } from './dto/create-organization.dto';
import { AvatarUploadUrlDto } from '@/platform/users/dto/avatar-upload.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '@/common/decorators/current-user.decorator';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto, paginate } from '@/common/dto/pagination.dto';
import { AuditService } from '@/kernel/audit/audit.service';
import { Audited } from '@/kernel/audit/audited.decorator';
import { RequiresPlan } from '@/kernel/plans/plan-feature.decorator';

class AuditQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  action?: string;
}

@ApiTags('organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(
    private orgsService: OrganizationsService,
    private audit: AuditService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current organization' })
  findMine(@CurrentUser() user: JwtPayload) {
    return this.orgsService.findMine(user.orgId);
  }

  @Patch('me')
  @UseGuards(RolesGuard)
  @Roles('OWNER')
  @ApiOperation({ summary: 'Update organization details (owner only)' })
  @Audited('organization.update', { targetType: 'organization', target: 'result', fields: ['name', 'description', 'logoUrl'] })
  update(@CurrentUser() user: JwtPayload, @Body() dto: UpdateOrganizationDto) {
    return this.orgsService.update(user.orgId, dto);
  }

  @Post('me/logo/upload-url')
  @UseGuards(RolesGuard)
  @Roles('OWNER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a short-lived presigned URL to upload a new org logo to R2 (owner only)' })
  createLogoUploadUrl(@CurrentUser() user: JwtPayload, @Body() dto: AvatarUploadUrlDto) {
    return this.orgsService.createLogoUploadUrl(user.orgId, dto);
  }

  /** The organization's audit trail (Business plan): who changed what, newest first. */
  @Get('me/audit')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequiresPlan('auditLog')
  @ApiOperation({ summary: "Organization audit log (owner/admin, Business plan)" })
  async auditLog(
    @CurrentUser() user: JwtPayload,
    @Query() query: AuditQueryDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.audit.listForOrg(user.orgId, { page, limit, action: query.action });
    return paginate(rows, total, page, limit);
  }

  @Get('me/audit/actions')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @RequiresPlan('auditLog')
  auditActions(@CurrentUser() user: JwtPayload) {
    return this.audit.actionsForOrg(user.orgId);
  }
}
