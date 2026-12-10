import { Global, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { PermissionRegistry } from './permission-registry.service';
import { Pdp } from './pdp.service';
import { PermissionResolver } from './permission-resolver.service';
import { PermissionGuard } from './permission.guard';
import { PermissionMetadataDiscovery } from './permission-metadata.discovery';
import { PermissionMappingValidator } from './permission-mapping.validator';
import { ShadowAuthService } from './shadow-auth.service';
import { AuthorizationBootstrapService } from './authorization-bootstrap.service';
import { AuthorizationController } from './authorization.controller';
import { CustomRolesService } from './custom-roles/custom-roles.service';
import { CustomRolesController } from './custom-roles/custom-roles.controller';

/**
 * Global authorization kernel: permission catalog, persistence (sync + seed), the PDP,
 * permission resolution + reflection + endpoint discovery, and the shadow harness.
 * Enforcement stays with the legacy RolesGuard; PermissionGuard is provided but NOT wired.
 * Custom roles (Business plan) are the exception: RolesGuard lets a member through when one of
 * their org's custom roles grants the endpoint's @RequirePermission (see CustomRolesService).
 */
@Global()
@Module({
  imports: [DiscoveryModule],
  controllers: [AuthorizationController, CustomRolesController],
  providers: [
    PermissionRegistry,
    Pdp,
    PermissionResolver,
    PermissionGuard,
    PermissionMetadataDiscovery,
    PermissionMappingValidator,
    ShadowAuthService,
    AuthorizationBootstrapService,
    CustomRolesService,
  ],
  exports: [
    PermissionRegistry,
    Pdp,
    PermissionResolver,
    ShadowAuthService,
    PermissionMetadataDiscovery,
    CustomRolesService,
  ],
})
export class AuthorizationModule {}
