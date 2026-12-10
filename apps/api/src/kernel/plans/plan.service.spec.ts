import { PlanService } from "./plan.service";
import { PlanFeatureException, PlanLimitException } from "./plan.errors";
import { PLANS } from "./plans";

describe("PlanService", () => {
  let prisma: any;
  let audit: any;
  let service: PlanService;

  const onPlan = (plan: string) => prisma.organization.findUnique.mockResolvedValue({ plan });

  beforeEach(() => {
    prisma = {
      organization: { findUnique: jest.fn(), update: jest.fn() },
      membership: { count: jest.fn().mockResolvedValue(0) },
      invitation: { count: jest.fn().mockResolvedValue(0) },
      team: { count: jest.fn().mockResolvedValue(0) },
      issue: { count: jest.fn().mockResolvedValue(0) },
      goal: { count: jest.fn().mockResolvedValue(0) },
    };
    audit = { record: jest.fn() };
    service = new PlanService(prisma, audit);
  });

  it("allows adding below the Free limit", async () => {
    onPlan("FREE");
    prisma.team.count.mockResolvedValue(1);
    await expect(service.assertCanAdd("org", "teams")).resolves.toBeUndefined();
  });

  it("blocks the team that would go over the Free limit, with details for the UI", async () => {
    onPlan("FREE");
    prisma.team.count.mockResolvedValue(2);
    const err = await service.assertCanAdd("org", "teams").catch((e) => e);
    expect(err).toBeInstanceOf(PlanLimitException);
    expect(err.getStatus()).toBe(403);
    expect(err.getResponse()).toMatchObject({
      code: "PLAN_LIMIT_REACHED",
      limit: "teams",
      max: 2,
      used: 2,
      upgradeTo: "TEAM",
    });
  });

  it("counts pending invitations as seats", async () => {
    onPlan("FREE");
    prisma.membership.count.mockResolvedValue(3);
    prisma.invitation.count.mockResolvedValue(2);
    await expect(service.assertCanAdd("org", "people")).rejects.toBeInstanceOf(PlanLimitException);
  });

  it("lets an invitation be accepted at exactly the limit (adding 0)", async () => {
    onPlan("FREE");
    prisma.membership.count.mockResolvedValue(4);
    prisma.invitation.count.mockResolvedValue(1);
    await expect(service.assertCanAdd("org", "people", 0)).resolves.toBeUndefined();
  });

  it("suggests Business when Team is also full", async () => {
    onPlan("TEAM");
    prisma.membership.count.mockResolvedValue(15);
    const err = await service.assertCanAdd("org", "people").catch((e) => e);
    expect(err.getResponse()).toMatchObject({ upgradeTo: "BUSINESS" });
  });

  it("never limits unlimited counts on paid plans", async () => {
    onPlan("TEAM");
    prisma.issue.count.mockResolvedValue(10_000);
    await expect(service.assertCanAdd("org", "issues")).resolves.toBeUndefined();
  });

  it("locks features by plan", async () => {
    onPlan("TEAM");
    await expect(service.assertFeature("org", "business")).resolves.toBeUndefined();
    await expect(service.assertFeature("org", "auditLog")).rejects.toBeInstanceOf(
      PlanFeatureException,
    );
  });

  it("limits history to 90 days on Free only", async () => {
    onPlan("FREE");
    const cutoff = await service.historyCutoff("org");
    const days = (Date.now() - cutoff!.getTime()) / 86_400_000;
    expect(days).toBeGreaterThanOrEqual(90);
    expect(days).toBeLessThan(91);
    onPlan("TEAM");
    await expect(service.historyCutoff("org")).resolves.toBeNull();
  });

  it("clamps a requested range to the history window on Free", async () => {
    onPlan("FREE");
    const range = await service.historyRange("org", "2000-01-01", "2000-02-01");
    expect(range!.gte!.getTime()).toBeGreaterThan(new Date("2000-01-01").getTime());
    expect(range!.lte).toEqual(new Date("2000-02-01"));
  });

  it("passes ranges through untouched on paid plans", async () => {
    onPlan("TEAM");
    await expect(service.historyRange("org")).resolves.toBeUndefined();
    await expect(service.historyRange("org", "2000-01-01")).resolves.toEqual({ gte: new Date("2000-01-01") });
  });

  it("matches the numbers on the pricing page", () => {
    expect(PLANS.FREE.limits).toEqual({ people: 5, teams: 2, issues: 250, activeGoals: 5 });
    expect(PLANS.TEAM.limits.people).toBe(15);
    expect(PLANS.BUSINESS.limits.people).toBe(50);
  });
});
