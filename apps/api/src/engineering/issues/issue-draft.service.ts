import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { IssuePriority, MembershipStatus } from "@prisma/client";
import { PrismaService } from "@/prisma/prisma.service";
import { OrgAiService } from "@/kernel/ai/org-ai.service";
import { DraftIssueDto } from "./dto/issue.dto";

/** What the AI step returns: ids of real org records only, never free text for them. */
export interface IssueDraft {
  title?: string;
  description?: string;
  teamId?: string;
  assigneeId?: string;
  priority?: IssuePriority;
  labelIds: string[];
  projectId?: string;
  cycleId?: string;
  dueDate?: string;
  estimate?: number;
}

interface ModelDraft {
  title?: unknown;
  description?: unknown;
  team?: unknown;
  assignee?: unknown;
  priority?: unknown;
  labels?: unknown;
  project?: unknown;
  cycle?: unknown;
  dueDate?: unknown;
  estimate?: unknown;
}

/** Per person: enough for real use, low enough to keep the AI bill predictable. */
const RATE_LIMIT = { max: 20, windowMs: 10 * 60_000 };
const TIMEOUT_MS = 9_000;
const PRIORITIES: IssuePriority[] = ["URGENT", "HIGH", "MEDIUM", "LOW", "NONE"];

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/**
 * The optional AI half of "describe an issue in a sentence" (voice or typed). The web app
 * already fills the form on the device (issue-intent.ts); this refines it with a language
 * model when the organization has AI (Settings -> AI, or the platform default): a cleaner title, a description, and any field the on-device
 * parser missed.
 *
 * The model only sees names (teams, people, labels, projects, cycles) and answers with names;
 * we map them back to ids here, so it can't invent or reach records outside the organization.
 */
@Injectable()
export class IssueDraftService {
  private readonly calls = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: OrgAiService,
  ) {}

  /** AI on for the org and a model available (its own key, or the platform's). */
  isAvailable(orgId: string): Promise<boolean> {
    return this.ai.isAvailable(orgId);
  }

  async draft(user: { sub: string; orgId: string }, dto: DraftIssueDto): Promise<IssueDraft> {
this.rateLimit(user.sub);

    const ctx = await this.context(user.orgId, user.sub);
    const today = /^\d{4}-\d{2}-\d{2}$/.test(dto.today ?? "")
      ? dto.today!
      : new Date().toISOString().slice(0, 10);
    const raw = await this.ai.complete(user.orgId, {
      system: "You extract structured issue fields. Reply with valid JSON only.",
      user: this.prompt(dto.text, ctx, today),
      maxTokens: 600,
      temperature: 0.1,
      timeoutMs: TIMEOUT_MS,
    });
    return this.resolve(this.parseJson(raw), ctx);
  }

  // --- organization context -------------------------------------------------------------

  private async context(orgId: string, userId: string) {
    const [teams, members, labels, projects, cycles] = await Promise.all([
      this.prisma.team.findMany({
        where: { orgId, archivedAt: null },
        select: { id: true, key: true, name: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.membership.findMany({
        where: { orgId, status: MembershipStatus.ACTIVE },
        select: { user: { select: { id: true, firstName: true, lastName: true } } },
        take: 200,
      }),
      this.prisma.issueLabel.findMany({
        where: { orgId },
        select: { id: true, name: true, teamId: true },
        take: 200,
      }),
      this.prisma.project.findMany({
        where: { orgId, archivedAt: null, status: { notIn: ["COMPLETED", "CANCELED"] } },
        select: { id: true, name: true },
        take: 100,
      }),
      this.prisma.cycle.findMany({
        where: { orgId, completedAt: null, endsAt: { gte: new Date() } },
        select: { id: true, number: true, name: true, teamId: true, startsAt: true, endsAt: true },
        orderBy: { startsAt: "asc" },
        take: 50,
      }),
    ]);
    const people = members.map((m) => m.user);
    return { teams, people, labels, projects, cycles, meId: userId };
  }

  // --- prompt ----------------------------------------------------------------------------

  private prompt(
    text: string,
    ctx: Awaited<ReturnType<IssueDraftService["context"]>>,
    today: string,
  ): string {
    const weekday = new Date(`${today}T12:00:00Z`).toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC",
    });
    const me = ctx.people.find((p) => p.id === ctx.meId);
    const list = (xs: string[]) => (xs.length ? xs.join("; ") : "(none)");
    const now = Date.now();
    return `Turn the request below into one issue for a team's issue tracker.

Today is ${weekday}, ${today}. The person speaking is ${me ? `${me.firstName} ${me.lastName}` : "unknown"} ("me").

Teams: ${list(ctx.teams.map((t) => `${t.name} (${t.key})`))}
People: ${list(ctx.people.map((p) => `${p.firstName} ${p.lastName}`))}
Labels: ${list([...new Set(ctx.labels.map((l) => l.name))])}
Projects: ${list(ctx.projects.map((p) => p.name))}
Cycles: ${list(ctx.cycles.map((c) => `${c.name ?? `Cycle ${c.number}`} (${c.startsAt.getTime() <= now ? "current" : "upcoming"})`))}

Request (may be speech-to-text, without punctuation):
"${text.replace(/"/g, "'")}"

Return ONLY a JSON object, no markdown:
{
  "title": "short imperative or descriptive title, no assignee/priority/date words, max 80 chars",
  "description": "extra detail from the request, or empty string",
  "team": "a team name from the list or empty",
  "assignee": "a person's full name from the list, or empty",
  "priority": "URGENT | HIGH | MEDIUM | LOW | NONE",
  "labels": ["label names from the list"],
  "project": "a project name from the list or empty",
  "cycle": "a cycle from the list or empty",
  "dueDate": "YYYY-MM-DD or empty",
  "estimate": number or null
}

Rules: use only names from the lists above; leave a field empty when the request doesn't say it; "me"/"myself" means the person speaking; never invent people, labels or projects.`;
  }

  /** Salvages the JSON object from a possibly chatty reply. */
  parseJson(text: string): ModelDraft {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) return {};
    try {
      return JSON.parse(
        text
          .slice(start, end + 1)
          .replace(/\/\/.*$/gm, "")
          .replace(/,(\s*[}\]])/g, "$1"),
      ) as ModelDraft;
    } catch {
      return {};
    }
  }

  // --- names back to ids -------------------------------------------------------------------

  resolve(d: ModelDraft, ctx: Awaited<ReturnType<IssueDraftService["context"]>>): IssueDraft {
    const out: IssueDraft = { labelIds: [] };

    const title = str(d.title);
    if (title) out.title = title.slice(0, 255);
    const description = str(d.description);
    if (description) out.description = description.slice(0, 5000);

    const team = str(d.team);
    if (team) {
      const t = norm(team).replace(/\s*\(.*\)$/, "");
      out.teamId = ctx.teams.find((x) => norm(x.name) === t || x.key.toLowerCase() === t)?.id;
    }

    const assignee = str(d.assignee);
    if (assignee) {
      const a = norm(assignee);
      if (a === "me" || a === "myself") out.assigneeId = ctx.meId;
      else {
        const full = ctx.people.filter((p) => norm(`${p.firstName} ${p.lastName}`) === a);
        const first = ctx.people.filter((p) => norm(p.firstName) === a);
        const pick = full.length === 1 ? full[0] : first.length === 1 ? first[0] : undefined;
        out.assigneeId = pick?.id;
      }
    }

    const priority = str(d.priority)?.toUpperCase();
    // NONE is the default anyway; treat it as "not said" so it never overrides the device's pick.
    if (priority && priority !== "NONE" && PRIORITIES.includes(priority as IssuePriority)) {
      out.priority = priority as IssuePriority;
    }

    if (Array.isArray(d.labels)) {
      for (const name of d.labels) {
        const n = typeof name === "string" ? norm(name) : "";
        // Prefer the issue's team's own label, then a workspace-wide one.
        const label =
          ctx.labels.find((l) => norm(l.name) === n && l.teamId === out.teamId) ??
          ctx.labels.find((l) => norm(l.name) === n && l.teamId === null);
        if (label && !out.labelIds.includes(label.id)) out.labelIds.push(label.id);
      }
    }

    const project = str(d.project);
    if (project) out.projectId = ctx.projects.find((p) => norm(p.name) === norm(project))?.id;

    const cycle = str(d.cycle);
    if (cycle) {
      const c = norm(cycle).replace(/\s*\(.*\)$/, "");
      const now = Date.now();
      const inTeam = ctx.cycles.filter((x) => !out.teamId || x.teamId === out.teamId);
      out.cycleId = (
        inTeam.find((x) => norm(x.name ?? `cycle ${x.number}`) === c) ??
        (/current|this|active/.test(c)
          ? inTeam.find((x) => x.startsAt.getTime() <= now)
          : undefined) ??
        (/next|upcoming/.test(c) ? inTeam.find((x) => x.startsAt.getTime() > now) : undefined)
      )?.id;
    }

    const due = str(d.dueDate);
    if (due && /^\d{4}-\d{2}-\d{2}$/.test(due) && !Number.isNaN(Date.parse(due))) out.dueDate = due;

    const estimate =
      typeof d.estimate === "number"
        ? d.estimate
        : typeof d.estimate === "string" && d.estimate.trim()
          ? Number(d.estimate)
          : NaN;
    if (Number.isInteger(estimate) && estimate >= 0 && estimate <= 100) out.estimate = estimate;

    return out;
  }

  private rateLimit(userId: string): void {
    const now = Date.now();
    const recent = (this.calls.get(userId) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
    if (recent.length >= RATE_LIMIT.max) {
      throw new HttpException(
        "Too many AI drafts in a short time. The form was still filled in on your device.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.calls.set(userId, recent);
  }
}
