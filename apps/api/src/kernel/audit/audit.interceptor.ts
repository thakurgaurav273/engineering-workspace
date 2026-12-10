import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable, tap } from "rxjs";
import { AUDITED_KEY, AuditedOptions } from "./audited.decorator";
import { AuditService } from "./audit.service";

const SECRET = /pass(word)?|token|secret|key/i;

/** Writes the event declared by @Audited() once the request has succeeded. Best-effort. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") return next.handle();
    const meta = this.reflector.get<(AuditedOptions & { action: string }) | undefined>(
      AUDITED_KEY,
      context.getHandler(),
    );
    if (!meta) return next.handle();

    const req = context.switchToHttp().getRequest();
    const user = req.user as
      { sub?: string; email?: string; orgId?: string; actingAsOrgId?: string } | undefined;
    if (!user?.orgId) return next.handle();

    return next.handle().pipe(
      tap((result) => {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const metadata: Record<string, unknown> = {};
        for (const field of meta.fields ?? []) {
          if (!SECRET.test(field) && body[field] !== undefined) metadata[field] = body[field];
        }
        // A platform operator acting on this tenant is shown as such.
        if (user.actingAsOrgId) metadata.viaPlatformAdmin = true;

        void this.audit.record({
          action: meta.action,
          actorId: user.sub,
          actorEmail: user.email,
          targetType: meta.targetType,
          targetId: this.targetId(meta.target ?? "param:id", req, result),
          orgId: user.orgId,
          metadata,
        });
      }),
    );
  }

  private targetId(
    source: string,
    req: { params?: Record<string, string>; body?: Record<string, unknown> },
    result: unknown,
  ) {
    if (source === "result") {
      const id = (result as { id?: unknown } | null)?.id;
      return typeof id === "string" ? id : null;
    }
    const [where, key] = source.split(":");
    const value = where === "param" ? req.params?.[key] : req.body?.[key];
    return typeof value === "string" ? value : null;
  }
}
