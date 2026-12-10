import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ShadowAuthService } from '../../kernel/authorization/shadow-auth.service';
import { CustomRolesService } from '../../kernel/authorization/custom-roles/custom-roles.service';
import {
  PERMISSION_KEY,
  PermissionRequirement,
} from '../../kernel/authorization/require-permission.decorator';
import { ROLES_KEY } from './roles.key';

export { ROLES_KEY };

/**
 * Authoritative role-based guard: allows when `requiredRoles.includes(user.role)`. When that
 * fails and the endpoint declares @RequirePermission, an organization's custom roles (Business
 * plan) can still let a member through if one of their roles grants that permission. It additionally hands the decision to the PDP shadow
 * harness: a synchronous role-parity check and, when the endpoint declares
 * @RequirePermission, a fire-and-forget permission comparison. Neither can change the
 * returned result (both no-op unless the `authz.shadow` flag is on).
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private shadow: ShadowAuthService,
    private customRoles: CustomRolesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;

    const request = context.switchToHttp().getRequest();
    const user = request?.user;
    const allow = requiredRoles.includes(user?.role);

    const shadowCtx = {
      principal: user ?? {},
      route: `${request?.method ?? ''} ${request?.originalUrl ?? request?.url ?? ''}`.trim(),
      handler: context.getHandler()?.name ?? 'unknown',
      requiredRoles,
      guardAllow: allow,
    };

    // SHADOW MODE ONLY - never alters `allow`.
    this.shadow.evaluate(shadowCtx);

    const requirement = this.reflector.getAllAndOverride<PermissionRequirement>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requirement) {
      void this.shadow.evaluatePermission({ ...shadowCtx, requirement });
    }

    if (allow) return true;
    // Custom roles only extend org roles; a super admin acting on a tenant already passes above.
    if (!requirement || !user?.role || user?.actingAsOrgId) return false;
    return this.customRoles.allows(user, requirement);
  }
}
