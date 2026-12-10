import { Injectable, NotFoundException } from "@nestjs/common";
import { BillingCycle, InvitationStatus, MembershipStatus, Plan, Prisma } from "@prisma/client";
import { PrismaService } from "@/prisma/prisma.service";
import { AuditService } from "@/kernel/audit/audit.service";
import { HISTORY_DAYS_ON_FREE, PLANS, PlanDefinition, PlanFeature, PlanLimitKey } from "./plans";
import { PlanFeatureException, PlanLimitException } from "./plan.errors";

/** A Prisma client or an interactive transaction - counts can run inside the caller's tx. */
type Db = Prisma.TransactionClient | PrismaService;

export type PlanUsage = Record<PlanLimitKey, number>;

/**
 * Plan entitlements for an organization: which plan it is on, how much of each limit it uses,
 * and guards that services call before creating something that counts toward a limit.
 *
 * Limits only ever block ADDING. Nothing is deleted or hidden on a downgrade except history
 * older than HISTORY_DAYS_ON_FREE, which is filtered on read and comes back on upgrade.
 */
@Injectable()
export class PlanService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async planOf(orgId: string, db: Db = this.prisma): Promise<Plan> {
    const org = await db.organization.findUnique({ where: { id: orgId }, select: { plan: true } });
    if (!org) throw new NotFoundException("Organization not found");
    return org.plan;
  }

  async definitionOf(orgId: string, db: Db = this.prisma): Promise<PlanDefinition> {
    return PLANS[await this.planOf(orgId, db)];
  }

  async has(orgId: string, feature: PlanFeature): Promise<boolean> {
    return (await this.definitionOf(orgId)).features.includes(feature);
  }

  async assertFeature(orgId: string, feature: PlanFeature): Promise<void> {
    const plan = await this.planOf(orgId);
    if (!PLANS[plan].features.includes(feature)) throw new PlanFeatureException(plan, feature);
  }

  /** Current count for one limit. */
  async count(orgId: string, key: PlanLimitKey, db: Db = this.prisma): Promise<number> {
    switch (key) {
      case "people": {
        // Everyone who can sign in, plus seats held by pending invitations. (An invited existing
        // user also has an INVITED membership; the invitation row already counts that seat.)
        const [members, invites] = await Promise.all([
          db.membership.count({ where: { orgId, status: MembershipStatus.ACTIVE } }),
          db.invitation.count({
            where: { orgId, status: InvitationStatus.pending, expiresAt: { gt: new Date() } },
          }),
        ]);
        return members + invites;
      }
      case "teams":
        return db.team.count({ where: { orgId, archivedAt: null } });
      case "issues":
        // Archived and deleted issues don't count, so archiving frees room on Free.
        return db.issue.count({ where: { orgId, archivedAt: null, deletedAt: null } });
      case "activeGoals":
        return db.goal.count({ where: { orgId, status: "active", archivedAt: null } });
    }
  }

  async usage(orgId: string, db: Db = this.prisma): Promise<PlanUsage> {
    const [people, teams, issues, activeGoals] = await Promise.all([
      this.count(orgId, "people", db),
      this.count(orgId, "teams", db),
      this.count(orgId, "issues", db),
      this.count(orgId, "activeGoals", db),
    ]);
    return { people, teams, issues, activeGoals };
  }

  /**
   * Throws PlanLimitException when adding `adding` more of `key` would go over the plan's
   * limit. Pass the caller's transaction so the count sees the same snapshot as the insert.
   */
  async assertCanAdd(
    orgId: string,
    key: PlanLimitKey,
    adding = 1,
    db: Db = this.prisma,
  ): Promise<void> {
    const plan = await this.planOf(orgId, db);
    const limit = PLANS[plan].limits[key];
    if (limit === null) return;
    const used = await this.count(orgId, key, db);
    if (used + adding > limit) throw new PlanLimitException(plan, key, limit, used);
  }

  /**
   * Earliest date a Free organization may see check-ins and reviews from, or null when the
   * plan includes full history. Callers add `{ gte: cutoff }` to their date filter.
   */
  async historyCutoff(orgId: string): Promise<Date | null> {
    if (await this.has(orgId, "fullHistory")) return null;
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return new Date(today - HISTORY_DAYS_ON_FREE * 24 * 3_600_000);
  }

  /**
   * A Prisma date filter `{ gte?, lte? }` from optional from/to strings, clamped to the plan's
   * history window. Returns undefined when nothing restricts the range. Use for check-in
   * `date` and review `weekStart`.
   */
  async historyRange(orgId: string, from?: string, to?: string): Promise<{ gte?: Date; lte?: Date } | undefined> {
    const cutoff = await this.historyCutoff(orgId);
    let gte = from ? new Date(from) : undefined;
    if (cutoff && (!gte || gte < cutoff)) gte = cutoff;
    if (!gte && !to) return undefined;
    return { ...(gte && { gte }), ...(to && { lte: new Date(to) }) };
  }

  /** Everything the web app needs to show the plan, its limits and current usage. */
  async summary(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { plan: true, billingCycle: true, planRenewsAt: true, planUpdatedAt: true },
    });
    if (!org) throw new NotFoundException("Organization not found");
    const def = PLANS[org.plan];
    return {
      plan: org.plan,
      name: def.name,
      billingCycle: org.billingCycle,
      renewsAt: org.planRenewsAt,
      updatedAt: org.planUpdatedAt,
      limits: def.limits,
      features: def.features,
      historyDays: def.features.includes("fullHistory") ? null : HISTORY_DAYS_ON_FREE,
      usage: await this.usage(orgId),
    };
  }

  /** Platform super-admin: move an organization to another plan (upgrades come by email). */
  async setPlan(
    orgId: string,
    input: { plan: Plan; billingCycle?: BillingCycle | null; renewsAt?: Date | null },
    actor: { id?: string; email?: string },
  ) {
    const before = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { plan: true, billingCycle: true },
    });
    if (!before) throw new NotFoundException("Organization not found");
    const isFree = input.plan === "FREE";
    await this.prisma.organization.update({
      where: { id: orgId },
      data: {
        plan: input.plan,
        billingCycle: isFree ? null : (input.billingCycle ?? before.billingCycle ?? "MONTHLY"),
        planRenewsAt: isFree ? null : (input.renewsAt ?? null),
        planUpdatedAt: new Date(),
      },
    });
    await this.audit.record({
      action: "organization.plan.changed",
      actorId: actor.id,
      actorEmail: actor.email,
      targetType: "Organization",
      targetId: orgId,
      orgId,
      metadata: { from: before.plan, to: input.plan, billingCycle: input.billingCycle ?? null },
    });
    return this.summary(orgId);
  }
}
