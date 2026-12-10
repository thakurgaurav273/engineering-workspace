import { SetMetadata } from "@nestjs/common";

export const AUDITED_KEY = "audited";

export interface AuditedOptions {
  /** What the event is about, e.g. 'user', 'invoice'. */
  targetType: string;
  /**
   * Where the target id comes from: a route param (`param:id`), a body field (`body:userId`) or
   * the handler's result (`result`, reads `.id`). Default `param:id`.
   */
  target?: `param:${string}` | `body:${string}` | "result";
  /** Body fields worth keeping with the event (never secrets). */
  fields?: string[];
}

/**
 * Records an org audit event after the handler succeeds (see AuditInterceptor). Failed requests
 * aren't recorded. The actor and organization come from the signed-in user.
 *
 *   @Audited('member.role.change', { targetType: 'user', fields: ['role'] })
 */
export const Audited = (action: string, options: AuditedOptions) =>
  SetMetadata(AUDITED_KEY, { action, ...options });
