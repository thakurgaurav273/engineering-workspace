import { HttpException } from "@nestjs/common";
import { IssueDraftService } from "./issue-draft.service";

const now = Date.now();
const ctx = {
  meId: "me",
  teams: [
    { id: "t1", key: "PLT", name: "Platform" },
    { id: "t2", key: "PRD", name: "Product" },
  ],
  people: [
    { id: "me", firstName: "Aditi", lastName: "Rao" },
    { id: "k", firstName: "Karan", lastName: "Malhotra" },
    { id: "k2", firstName: "Karan", lastName: "Shah" },
    { id: "s", firstName: "Sneha", lastName: "Iyer" },
  ],
  labels: [
    { id: "bug", name: "Bug", teamId: null },
    { id: "bug-plt", name: "Bug", teamId: "t1" },
    { id: "fe", name: "Frontend", teamId: null },
  ],
  projects: [{ id: "p1", name: "Mobile App" }],
  cycles: [
    {
      id: "c1",
      number: 4,
      name: null,
      teamId: "t1",
      startsAt: new Date(now - 86_400_000),
      endsAt: new Date(now + 86_400_000),
    },
    {
      id: "c2",
      number: 5,
      name: null,
      teamId: "t1",
      startsAt: new Date(now + 2 * 86_400_000),
      endsAt: new Date(now + 9 * 86_400_000),
    },
  ],
};

describe("IssueDraftService", () => {
  let service: IssueDraftService;
  let ai: { complete: jest.Mock; isAvailable: jest.Mock };

  beforeEach(() => {
    ai = { complete: jest.fn(), isAvailable: jest.fn() };
    service = new IssueDraftService({} as any, ai as any);
  });

  describe("resolve (model names -> org ids)", () => {
    it("maps every field to real records", () => {
      const out = service.resolve(
        {
          title: "Checkout fails on Safari",
          description: "Only on iOS 17",
          team: "Platform",
          assignee: "Sneha Iyer",
          priority: "high",
          labels: ["Bug", "frontend"],
          project: "mobile app",
          cycle: "current",
          dueDate: "2026-12-11",
          estimate: 3,
        },
        ctx as any,
      );
      expect(out).toEqual({
        title: "Checkout fails on Safari",
        description: "Only on iOS 17",
        teamId: "t1",
        assigneeId: "s",
        priority: "HIGH",
        labelIds: ["bug-plt", "fe"],
        projectId: "p1",
        cycleId: "c1",
        dueDate: "2026-12-11",
        estimate: 3,
      });
    });

    it("drops anything that isn't in the organization", () => {
      const out = service.resolve(
        {
          assignee: "Rakesh Kumar",
          labels: ["Security"],
          project: "Moonshot",
          team: "Growth",
          priority: "CRITICAL",
        },
        ctx as any,
      );
      expect(out).toEqual({ labelIds: [] });
    });

    it("won't guess between two people with the same first name", () => {
      expect(service.resolve({ assignee: "Karan" }, ctx as any).assigneeId).toBeUndefined();
      expect(service.resolve({ assignee: "Karan Shah" }, ctx as any).assigneeId).toBe("k2");
    });

    it("understands me, and treats NONE / blank estimate as not said", () => {
      const out = service.resolve(
        { assignee: "me", priority: "NONE", estimate: null, dueDate: "Friday" },
        ctx as any,
      );
      expect(out).toEqual({ assigneeId: "me", labelIds: [] });
    });

    it("picks the upcoming cycle for 'next'", () => {
      expect(service.resolve({ team: "PLT", cycle: "next" }, ctx as any).cycleId).toBe("c2");
    });
  });

  describe("parseJson", () => {
    it("salvages JSON from chatty or broken replies", () => {
      expect(service.parseJson('Sure!\n```json\n{"title": "A", "labels": ["Bug",],}\n```')).toEqual(
        { title: "A", labels: ["Bug"] },
      );
      expect(service.parseJson("I can't help with that")).toEqual({});
    });
  });

  describe("draft", () => {
    const user = { sub: "me", orgId: "o" };

    beforeEach(() => {
      jest.spyOn(service as any, "context").mockResolvedValue(ctx);
    });

    it("refuses when the org has no AI (off or not set up)", async () => {
      ai.complete.mockRejectedValue(new HttpException("AI isn't set up", 503));
      await expect(service.draft(user, { text: "fix login" })).rejects.toMatchObject({ status: 503 });
    });

    it("sends org names, today's date and the request through the org's AI; returns resolved ids", async () => {
      ai.complete.mockResolvedValue('{"title":"Fix login","assignee":"Karan Malhotra","priority":"URGENT"}');
      const out = await service.draft(user, { text: 'fix login "now" for karan', today: "2026-12-10" });
      expect(out).toEqual({ title: "Fix login", assigneeId: "k", priority: "URGENT", labelIds: [] });
      const [orgId, req] = ai.complete.mock.calls[0];
      expect(orgId).toBe("o");
      expect(req.user).toContain("Thursday, 2026-12-10");
      expect(req.user).toContain("Karan Malhotra");
      expect(req.user).toContain("fix login 'now' for karan");
    });

    it("limits how often one person can ask", async () => {
      ai.complete.mockResolvedValue("{}");
      for (let i = 0; i < 20; i++) await service.draft(user, { text: "fix login" });
      await expect(service.draft(user, { text: "fix login" })).rejects.toMatchObject({ status: 429 });
      // Someone else isn't affected.
      await expect(service.draft({ sub: "other", orgId: "o" }, { text: "fix login" })).resolves.toBeDefined();
    });
  });
});
