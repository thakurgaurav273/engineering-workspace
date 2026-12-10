import { Reflector } from "@nestjs/core";
import { lastValueFrom, of, throwError } from "rxjs";
import { AuditInterceptor } from "./audit.interceptor";

function ctx(req: any, meta: any) {
  const handler = () => undefined;
  Reflect.defineMetadata("audited", meta, handler);
  return {
    getType: () => "http",
    getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => req }),
  } as any;
}

describe("AuditInterceptor", () => {
  let audit: { record: jest.Mock };
  let interceptor: AuditInterceptor;

  beforeEach(() => {
    audit = { record: jest.fn() };
    interceptor = new AuditInterceptor(new Reflector(), audit as any);
  });

  const user = { sub: "u-1", email: "a@x.in", orgId: "org-1" };

  it("records the event with the actor, org, target and allowed fields", async () => {
    const req = { user, params: { id: "m-9" }, body: { role: "ADMIN", password: "nope" } };
    const meta = { action: "member.role.change", targetType: "user", fields: ["role", "password"] };
    await lastValueFrom(interceptor.intercept(ctx(req, meta), { handle: () => of({ ok: true }) }));
    expect(audit.record).toHaveBeenCalledWith({
      action: "member.role.change",
      actorId: "u-1",
      actorEmail: "a@x.in",
      targetType: "user",
      targetId: "m-9",
      orgId: "org-1",
      metadata: { role: "ADMIN" },
    });
  });

  it("takes the target from the result when asked", async () => {
    const req = { user, params: {}, body: {} };
    const meta = { action: "team.create", targetType: "team", target: "result" };
    await lastValueFrom(interceptor.intercept(ctx(req, meta), { handle: () => of({ id: "t-1" }) }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ targetId: "t-1" }));
  });

  it("records nothing when the request fails", async () => {
    const req = { user, params: { id: "x" }, body: {} };
    const meta = { action: "invoice.delete", targetType: "invoice" };
    await expect(
      lastValueFrom(
        interceptor.intercept(ctx(req, meta), { handle: () => throwError(() => new Error("no")) }),
      ),
    ).rejects.toThrow("no");
    expect(audit.record).not.toHaveBeenCalled();
  });
});
