import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CustomRolesService, MAX_CUSTOM_ROLES } from "./custom-roles.service";
import { RolesGuard } from "../../../common/guards/roles.guard";

const ENDPOINTS = [
  { roles: ["OWNER", "ADMIN"], permissions: ["business-operations:invoice:write"] },
  { roles: ["OWNER", "ADMIN"], permissions: ["business-operations:invoice:issue"] },
  { roles: ["OWNER", "ADMIN"], permissions: ["business-operations:payment:write"] },
  { roles: [], permissions: ["business-operations:invoice:read"] }, // open to members already
  { roles: ["OWNER", "ADMIN"], permissions: ["platform:user:manage"] }, // never grantable
  { roles: ["OWNER", "ADMIN"], permissions: [] },
];

describe("CustomRolesService", () => {
  let prisma: any;
  let plans: any;
  let cache: Map<string, unknown>;
  let service: CustomRolesService;

  const assigned = (...keys: string[]) =>
    prisma.userRoleAssignment.findMany.mockResolvedValue([
      { role: { rolePermissions: keys.map((key) => ({ permission: { key } })) } },
    ]);

  beforeEach(() => {
    prisma = {
      membership: {
        findUnique: jest.fn().mockResolvedValue({ status: "ACTIVE" }),
        findMany: jest.fn(),
      },
      userRoleAssignment: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      authzRole: {
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn().mockResolvedValue({ id: "r1" }),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      permission: { upsert: jest.fn(({ where }) => Promise.resolve({ id: `id:${where.key}` })) },
      rolePermission: { deleteMany: jest.fn(), createMany: jest.fn() },
      $transaction: jest.fn((arg) => (typeof arg === "function" ? arg(prisma) : Promise.all(arg))),
    };
    plans = { has: jest.fn().mockResolvedValue(true) };
    cache = new Map();
    const registry = {
      get: (key: string) => ({ name: key === "business-operations" ? "Business" : key }),
    };
    const endpoints = { discoverEndpoints: () => ENDPOINTS };
    service = new CustomRolesService(
      prisma,
      plans,
      { cache } as any,
      registry as any,
      endpoints as any,
    );
  });

  describe("catalog", () => {
    it("offers only admin-only, non-platform permissions, grouped by resource", () => {
      const groups = service.catalog();
      expect(groups.map((g) => g.resourceName)).toEqual(["Invoices", "Payments"]);
      expect(groups[0]).toMatchObject({ applicationName: "Business" });
      expect([...service.grantableKeys()].sort()).toEqual([
        "business-operations:invoice:issue",
        "business-operations:invoice:write",
        "business-operations:payment:write",
      ]);
    });
  });

  describe("allows", () => {
    const requirement = (p: string, mode: "any" | "all" = "any") => ({ permissions: [p], mode });

    it("lets a member through when one of their roles grants the permission", async () => {
      assigned("business-operations:invoice:issue");
      await expect(
        service.allows({ sub: "u", orgId: "o" }, requirement("business-operations:invoice:issue")),
      ).resolves.toBe(true);
    });

    it("denies a permission the roles don't grant", async () => {
      assigned("business-operations:invoice:write");
      await expect(
        service.allows({ sub: "u", orgId: "o" }, requirement("business-operations:payment:write")),
      ).resolves.toBe(false);
    });

    it("grants nothing on a plan without custom roles (kept, applies again on upgrade)", async () => {
      plans.has.mockResolvedValue(false);
      assigned("business-operations:invoice:issue");
      await expect(
        service.allows({ sub: "u", orgId: "o" }, requirement("business-operations:invoice:issue")),
      ).resolves.toBe(false);
      expect(prisma.userRoleAssignment.findMany).not.toHaveBeenCalled();
    });

    it("grants nothing to someone who is no longer an active member", async () => {
      prisma.membership.findUnique.mockResolvedValue({ status: "SUSPENDED" });
      assigned("business-operations:invoice:issue");
      await expect(
        service.allows({ sub: "u", orgId: "o" }, requirement("business-operations:invoice:issue")),
      ).resolves.toBe(false);
    });

    it("ignores stored permissions that are no longer grantable", async () => {
      assigned("platform:user:manage");
      await expect(
        service.allows({ sub: "u", orgId: "o" }, requirement("platform:user:manage")),
      ).resolves.toBe(false);
    });

    it("needs every permission in 'all' mode", async () => {
      assigned("business-operations:invoice:write");
      const req = {
        permissions: ["business-operations:invoice:write", "business-operations:invoice:issue"],
        mode: "all" as const,
      };
      await expect(service.allows({ sub: "u", orgId: "o" }, req)).resolves.toBe(false);
    });

    it("looks grants up once per request", async () => {
      assigned("business-operations:invoice:write");
      const req = requirement("business-operations:invoice:write");
      await service.allows({ sub: "u", orgId: "o" }, req);
      await service.allows({ sub: "u", orgId: "o" }, req);
      expect(prisma.userRoleAssignment.findMany).toHaveBeenCalledTimes(1);
    });
  });

  describe("create and update", () => {
    const view = {
      id: "r1",
      name: "Accountant",
      description: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      rolePermissions: [],
      userAssignments: [],
    };

    it("creates an org role with the chosen permissions", async () => {
      prisma.authzRole.findFirst.mockResolvedValue(view);
      await service.create("o", {
        name: "  Accountant ",
        permissions: ["business-operations:invoice:issue"],
      });
      const data = prisma.authzRole.create.mock.calls[0][0].data;
      expect(data).toMatchObject({ name: "Accountant", orgId: "o", isSystem: false, scope: "ORG" });
      expect(data.key).toMatch(/^custom:/);
      expect(data.rolePermissions.create).toEqual([
        { permissionId: "id:business-operations:invoice:issue" },
      ]);
    });

    it("rejects permissions that can't be granted", async () => {
      await expect(
        service.create("o", { name: "Ops", permissions: ["platform:user:manage"] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("rejects built-in role names", async () => {
      await expect(service.create("o", { name: "admin", permissions: [] })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it(`stops at ${MAX_CUSTOM_ROLES} roles`, async () => {
      prisma.authzRole.count.mockResolvedValue(MAX_CUSTOM_ROLES);
      await expect(
        service.create("o", { name: "One more", permissions: [] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("turns a duplicate name into a clear conflict", async () => {
      prisma.authzRole.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "x" }),
      );
      await expect(
        service.create("o", { name: "Accountant", permissions: [] }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it("can't touch another organization's role", async () => {
      prisma.authzRole.findFirst.mockResolvedValue(null);
      await expect(service.update("o", "theirs", { name: "Mine now" })).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.remove("o", "theirs")).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe("setMembers", () => {
    it("only assigns people in the organization", async () => {
      prisma.authzRole.findFirst.mockResolvedValue({ id: "r1" });
      prisma.membership.findMany.mockResolvedValue([{ userId: "a" }]);
      await expect(service.setMembers("o", "r1", ["a", "outsider"])).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.userRoleAssignment.deleteMany).not.toHaveBeenCalled();
    });
  });
});

describe("RolesGuard with custom roles", () => {
  const reflectorFor = (roles: string[] | undefined, requirement?: unknown) => ({
    getAllAndOverride: jest.fn((key: string) => (key === "roles" ? roles : requirement)),
  });
  const ctx = (user: unknown) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ user, method: "POST", url: "/x" }) }),
      getHandler: () => ({ name: "h" }),
      getClass: () => ({}),
    }) as any;
  const shadow = { evaluate: jest.fn(), evaluatePermission: jest.fn() };
  const requirement = { permissions: ["business-operations:invoice:issue"], mode: "any" };

  it("still lets owners and admins straight through", async () => {
    const customRoles = { allows: jest.fn() };
    const guard = new RolesGuard(
      reflectorFor(["OWNER", "ADMIN"], requirement) as any,
      shadow as any,
      customRoles as any,
    );
    await expect(guard.canActivate(ctx({ role: "ADMIN", sub: "u", orgId: "o" }))).resolves.toBe(
      true,
    );
    expect(customRoles.allows).not.toHaveBeenCalled();
  });

  it("lets a member through when a custom role grants the endpoint's permission", async () => {
    const customRoles = { allows: jest.fn().mockResolvedValue(true) };
    const guard = new RolesGuard(
      reflectorFor(["OWNER", "ADMIN"], requirement) as any,
      shadow as any,
      customRoles as any,
    );
    await expect(guard.canActivate(ctx({ role: "MEMBER", sub: "u", orgId: "o" }))).resolves.toBe(
      true,
    );
  });

  it("never grants on endpoints without a permission tag", async () => {
    const customRoles = { allows: jest.fn().mockResolvedValue(true) };
    const guard = new RolesGuard(
      reflectorFor(["OWNER"], undefined) as any,
      shadow as any,
      customRoles as any,
    );
    await expect(guard.canActivate(ctx({ role: "MEMBER", sub: "u", orgId: "o" }))).resolves.toBe(
      false,
    );
    expect(customRoles.allows).not.toHaveBeenCalled();
  });
});
