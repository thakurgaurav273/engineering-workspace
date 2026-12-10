import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { MembershipStatus, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { PrismaService } from "@/prisma/prisma.service";
import { PlanService } from "@/kernel/plans/plan.service";
import { RequestContextService } from "@/kernel/context/request-context.service";
import { RegistryService } from "@/kernel/registry/registry.service";
import { PermissionMetadataDiscovery } from "../permission-metadata.discovery";
import { PermissionRequirement } from "../require-permission.decorator";

/** How many custom roles one organization can have. */
export const MAX_CUSTOM_ROLES = 25;

export interface GrantablePermission {
  key: string;
  label: string;
}

export interface PermissionGroup {
  application: string;
  applicationName: string;
  resource: string;
  resourceName: string;
  permissions: GrantablePermission[];
}

export interface CustomRoleView {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
  members: { id: string; name: string | null; email: string }[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RoleInput {
  name: string;
  description?: string | null;
  permissions: string[];
}

const RESOURCE_NAMES: Record<string, string> = {
  client: "Clients",
  company: "Company details",
  invoice: "Invoices",
  quotation: "Quotations",
  proposal: "Proposals",
  "offer-letter": "Offer letters",
  payment: "Payments",
  "document-numbering": "Document numbering",
  "document-template": "Document templates",
  tax: "Tax settings",
};

const ACTION_LABELS: Record<string, string> = {
  write: "Create, edit and delete",
  issue: "Issue (finalize)",
  send: "Send",
  manage: "Manage",
};

const humanize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");

/**
 * Custom roles (Business plan). Owner, Admin and Member stay the base roles; a custom role
 * GRANTS members extra actions that are otherwise for owners and admins only, such as an
 * "Accountant" who can issue invoices and record payments. Grants never take access away.
 *
 * What can be granted is discovered, not hardcoded: every permission on an endpoint that is
 * limited to org roles (@Roles + @RequirePermission). Tagging a new admin-only endpoint makes
 * it grantable. RolesGuard asks `allows()` when the base role alone is not enough.
 *
 * On a plan without `rolesAndPermissions` roles stay stored and readable but grant nothing,
 * and can't be edited; they apply again after an upgrade.
 */
@Injectable()
export class CustomRolesService {
  private catalogCache: PermissionGroup[] | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly plans: PlanService,
    private readonly context: RequestContextService,
    private readonly registry: RegistryService,
    private readonly endpoints: PermissionMetadataDiscovery,
  ) {}

  // ---------------------------------------------------------------- catalog

  /** Permissions a custom role can grant, grouped by application and resource. */
  catalog(): PermissionGroup[] {
    if (this.catalogCache) return this.catalogCache;
    const keys = new Set<string>();
    for (const e of this.endpoints.discoverEndpoints()) {
      if (e.roles.length === 0) continue;
      for (const p of e.permissions) if (!p.startsWith("platform:")) keys.add(p);
    }
    const groups = new Map<string, PermissionGroup>();
    for (const key of [...keys].sort()) {
      const [application, resource, action] = key.split(":");
      const id = `${application}:${resource}`;
      let group = groups.get(id);
      if (!group) {
        group = {
          application,
          applicationName: this.registry.get(application)?.name ?? humanize(application),
          resource,
          resourceName: RESOURCE_NAMES[resource] ?? humanize(resource),
          permissions: [],
        };
        groups.set(id, group);
      }
      group.permissions.push({ key, label: ACTION_LABELS[action] ?? humanize(action) });
    }
    this.catalogCache = [...groups.values()];
    return this.catalogCache;
  }

  grantableKeys(): Set<string> {
    return new Set(this.catalog().flatMap((g) => g.permissions.map((p) => p.key)));
  }

  // ---------------------------------------------------------------- enforcement

  /**
   * The permissions a person's custom roles grant in an organization. Empty when the plan
   * doesn't include custom roles or the person isn't an active member. Cached per request.
   */
  async grantsFor(userId: string, orgId: string): Promise<Set<string>> {
    const cacheKey = `custom-roles:${userId}:${orgId}`;
    const cache = this.context.cache;
    const cached = cache?.get(cacheKey) as Set<string> | undefined;
    if (cached) return cached;

    const grants = new Set<string>();
    if (await this.plans.has(orgId, "rolesAndPermissions")) {
      const membership = await this.prisma.membership.findUnique({
        where: { userId_orgId: { userId, orgId } },
        select: { status: true },
      });
      if (membership?.status === MembershipStatus.ACTIVE) {
        const assignments = await this.prisma.userRoleAssignment.findMany({
          where: { userId, orgId, role: { orgId } },
          select: {
            role: {
              select: { rolePermissions: { select: { permission: { select: { key: true } } } } },
            },
          },
        });
        const grantable = this.grantableKeys();
        for (const a of assignments) {
          for (const rp of a.role.rolePermissions) {
            if (grantable.has(rp.permission.key)) grants.add(rp.permission.key);
          }
        }
      }
    }
    cache?.set(cacheKey, grants);
    return grants;
  }

  /** Does a custom role let this person past an endpoint their base role can't reach? */
  async allows(
    principal: { sub?: string; orgId?: string },
    requirement: PermissionRequirement | undefined,
  ): Promise<boolean> {
    const perms = requirement?.permissions ?? [];
    if (!principal.sub || !principal.orgId || perms.length === 0) return false;
    const grants = await this.grantsFor(principal.sub, principal.orgId);
    if (grants.size === 0) return false;
    return requirement?.mode === "all"
      ? perms.every((p) => grants.has(p))
      : perms.some((p) => grants.has(p));
  }

  // ---------------------------------------------------------------- CRUD

  async list(orgId: string): Promise<CustomRoleView[]> {
    const roles = await this.prisma.authzRole.findMany({
      where: { orgId },
      orderBy: { name: "asc" },
      include: {
        rolePermissions: { select: { permission: { select: { key: true } } } },
        userAssignments: {
          where: { orgId },
          select: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
        },
      },
    });
    return roles.map((r) => this.view(r));
  }

  async create(orgId: string, input: RoleInput): Promise<CustomRoleView> {
    const count = await this.prisma.authzRole.count({ where: { orgId } });
    if (count >= MAX_CUSTOM_ROLES) {
      throw new BadRequestException(
        `An organization can have up to ${MAX_CUSTOM_ROLES} custom roles.`,
      );
    }
    const name = this.cleanName(input.name);
    const permissionIds = await this.permissionIds(input.permissions);
    try {
      const role = await this.prisma.authzRole.create({
        data: {
          key: `custom:${randomUUID()}`,
          name,
          description: input.description?.trim() || null,
          scope: "ORG",
          isSystem: false,
          orgId,
          rolePermissions: { create: permissionIds.map((permissionId) => ({ permissionId })) },
        },
      });
      return this.get(orgId, role.id);
    } catch (error) {
      throw this.nameConflict(error, name);
    }
  }

  async update(orgId: string, id: string, input: Partial<RoleInput>): Promise<CustomRoleView> {
    await this.require(orgId, id);
    const data: Prisma.AuthzRoleUpdateInput = {};
    if (input.name !== undefined) data.name = this.cleanName(input.name);
    if (input.description !== undefined) data.description = input.description?.trim() || null;
    const permissionIds = input.permissions ? await this.permissionIds(input.permissions) : null;
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.authzRole.update({ where: { id }, data });
        if (permissionIds) {
          await tx.rolePermission.deleteMany({ where: { roleId: id } });
          if (permissionIds.length) {
            await tx.rolePermission.createMany({
              data: permissionIds.map((permissionId) => ({ roleId: id, permissionId })),
            });
          }
        }
      });
    } catch (error) {
      throw this.nameConflict(error, typeof data.name === "string" ? data.name : "");
    }
    return this.get(orgId, id);
  }

  async remove(orgId: string, id: string): Promise<{ id: string }> {
    await this.require(orgId, id);
    await this.prisma.authzRole.delete({ where: { id } });
    return { id };
  }

  /** Replaces who holds a role. Everyone must belong to the organization. */
  async setMembers(orgId: string, id: string, userIds: string[]): Promise<CustomRoleView> {
    await this.require(orgId, id);
    const unique = [...new Set(userIds)];
    if (unique.length) {
      const members = await this.prisma.membership.findMany({
        where: {
          orgId,
          userId: { in: unique },
          status: { in: [MembershipStatus.ACTIVE, MembershipStatus.INVITED] },
        },
        select: { userId: true },
      });
      if (members.length !== unique.length) {
        throw new BadRequestException(
          "Everyone given a role must be a member of this organization.",
        );
      }
    }
    await this.prisma.$transaction([
      this.prisma.userRoleAssignment.deleteMany({ where: { roleId: id, orgId } }),
      this.prisma.userRoleAssignment.createMany({
        data: unique.map((userId) => ({ userId, roleId: id, orgId })),
        skipDuplicates: true,
      }),
    ]);
    return this.get(orgId, id);
  }

  /** The roles a person holds and what they grant (for the web app's buttons). */
  async mine(userId: string, orgId: string) {
    const [grants, roles] = await Promise.all([
      this.grantsFor(userId, orgId),
      this.prisma.authzRole.findMany({
        where: { orgId, userAssignments: { some: { userId, orgId } } },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);
    return { roles, grants: [...grants].sort() };
  }

  // ---------------------------------------------------------------- helpers

  private async get(orgId: string, id: string): Promise<CustomRoleView> {
    const role = await this.prisma.authzRole.findFirst({
      where: { id, orgId },
      include: {
        rolePermissions: { select: { permission: { select: { key: true } } } },
        userAssignments: {
          where: { orgId },
          select: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
        },
      },
    });
    if (!role) throw new NotFoundException("Role not found");
    return this.view(role);
  }

  private async require(orgId: string, id: string): Promise<void> {
    const role = await this.prisma.authzRole.findFirst({
      where: { id, orgId },
      select: { id: true },
    });
    if (!role) throw new NotFoundException("Role not found");
  }

  private view(role: {
    id: string;
    name: string;
    description: string | null;
    createdAt: Date;
    updatedAt: Date;
    rolePermissions: { permission: { key: string } }[];
    userAssignments: { user: { id: string; firstName: string; lastName: string; email: string } }[];
  }): CustomRoleView {
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      permissions: role.rolePermissions.map((rp) => rp.permission.key).sort(),
      members: role.userAssignments
        .map(({ user }) => ({
          id: user.id,
          name: `${user.firstName} ${user.lastName}`.trim() || null,
          email: user.email,
        }))
        .sort((a, b) => (a.name ?? a.email).localeCompare(b.name ?? b.email)),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  private cleanName(name: string): string {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) throw new BadRequestException("Give the role a name.");
    if (["owner", "admin", "member", "super admin"].includes(clean.toLowerCase())) {
      throw new BadRequestException(`"${clean}" is a built-in role. Pick another name.`);
    }
    return clean;
  }

  /** Validates keys against the grantable catalog and returns their Permission row ids. */
  private async permissionIds(keys: string[]): Promise<string[]> {
    const unique = [...new Set(keys)];
    const grantable = this.grantableKeys();
    const invalid = unique.filter((k) => !grantable.has(k));
    if (invalid.length) {
      throw new BadRequestException(`These permissions can't be granted: ${invalid.join(", ")}`);
    }
    const ids: string[] = [];
    for (const key of unique) {
      const [appKey, resource, action] = key.split(":");
      // Normally created at boot by AuthorizationBootstrapService; upsert in case that failed.
      const row = await this.prisma.permission.upsert({
        where: { key },
        create: { key, appKey, resource, action },
        update: {},
        select: { id: true },
      });
      ids.push(row.id);
    }
    return ids;
  }

  private nameConflict(error: unknown, name: string): unknown {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return new ConflictException(`A role named "${name}" already exists.`);
    }
    return error;
  }
}
