"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Avatar, Button, Card, CardHeader, Skeleton } from "@grovyn/ui/primitives";
import { avatarColor, userInitials } from "@grovyn/utils";
import { api } from "@/shared/lib/api";
import { isAuthenticated } from "@/platform/auth/auth";
import { hasFeature, upgradeHref, usePlan } from "./plan";

interface AuditRow {
  id: string;
  action: string;
  actorEmail: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
}

interface AuditPage {
  data: AuditRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Plain-English labels for the actions the API records (kernel/audit, @Audited handlers). */
const ACTION_LABELS: Record<string, string> = {
  "member.add": "added a member",
  "member.role.change": "changed a member's role",
  "member.status.change": "changed a member's access",
  "member.password.reset": "reset a member's password",
  "member.deactivate": "deactivated a member",
  "invitation.send": "sent an invitation",
  "invitation.revoke": "revoked an invitation",
  "ai.settings.update": "changed AI settings",
  "ai.key.connect": "connected an AI provider key",
  "ai.model.update": "changed the AI model",
  "ai.key.remove": "deleted an AI provider key",
  "role.create": "created a role",
  "role.update": "changed a role",
  "role.members.set": "changed who has a role",
  "role.delete": "deleted a role",
  "app-access.grant": "granted app access",
  "app-access.revoke": "revoked app access",
  "organization.update": "updated the organization",
  "organization.plan.changed": "changed the plan",
  "organization.suspend": "suspended the organization",
  "organization.activate": "reactivated the organization",
  "team.create": "created a team",
  "team.archive": "archived a team",
  "team.unarchive": "restored a team",
  "team.member.add": "added someone to a team",
  "team.member.remove": "removed someone from a team",
  "invoice.send": "sent an invoice",
  "invoice.issue": "issued an invoice",
  "invoice.cancel": "cancelled an invoice",
  "invoice.delete": "deleted an invoice",
  "payment.record": "recorded a payment",
  "payment.delete": "deleted a payment",
  "quotation.send": "sent a quotation",
  "quotation.cancel": "cancelled a quotation",
  "quotation.delete": "deleted a quotation",
  "proposal.send": "sent a proposal",
  "proposal.delete": "deleted a proposal",
  "offer-letter.send": "sent an offer letter",
  "offer-letter.cancel": "cancelled an offer letter",
  "offer-letter.delete": "deleted an offer letter",
  "client.archive": "archived a client",
  "client.restore": "restored a client",
  "company.update": "updated the company profile",
  "template.publish": "published a document template",
  "template.rollback": "rolled back a document template",
  "template.default": "set a default document template",
  "template.archive": "archived a document template",
};

const label = (action: string) => ACTION_LABELS[action] ?? action.replace(/[.-]/g, " ");

/** Short "role: ADMIN · email: x" summary of the fields kept with an event. */
function details(meta: Record<string, unknown>): string {
  return Object.entries(meta)
    .filter(([k]) => k !== "viaPlatformAdmin")
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

/** Settings -> Audit log (owner/admin, Business plan): who changed what in the organization. */
export function AuditLogSection() {
  const { data: plan } = usePlan();
  const allowed = hasFeature(plan, "auditLog");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");

  const { data: actions = [] } = useQuery<string[]>({
    queryKey: ["organizations", "audit", "actions"],
    queryFn: () => api.get("/organizations/me/audit/actions"),
    enabled: isAuthenticated() && allowed && !!plan,
  });
  const { data, isLoading } = useQuery<AuditPage>({
    queryKey: ["organizations", "audit", page, action],
    queryFn: () =>
      api.get(
        `/organizations/me/audit?page=${page}&limit=25${action ? `&action=${encodeURIComponent(action)}` : ""}`,
      ),
    enabled: isAuthenticated() && allowed && !!plan,
  });

  if (plan && !allowed) {
    return (
      <Card>
        <CardHeader
          title="Audit log"
          subtitle="A record of who changed what in your organization."
        />
        <div className="flex flex-wrap items-center justify-between gap-3 p-6">
          <div className="text-[13px] text-muted-foreground">
            The audit log is on the Business plan. Changes are already being recorded, so the full
            history is there when you upgrade.
          </div>
          <a
            href={upgradeHref("BUSINESS")}
            className="rounded-md bg-foreground px-3 py-1.5 text-[12.5px] font-semibold text-background hover:opacity-90"
          >
            Upgrade to Business
          </a>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Audit log"
        subtitle="Who changed members, access, settings and client documents."
      />
      <div className="space-y-3 p-6">
        <select
          aria-label="Filter by action"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-[13px] outline-none focus:border-foreground/40"
        >
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {label(a)}
            </option>
          ))}
        </select>

        {isLoading || !data ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : data.data.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-muted-foreground">
            Nothing recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {data.data.map((row) => {
              const name = row.actor
                ? `${row.actor.firstName} ${row.actor.lastName}`
                : (row.actorEmail ?? "Someone");
              const extra = details(row.metadata ?? {});
              return (
                <li key={row.id} className="flex items-start gap-3 py-2.5">
                  <Avatar
                    initials={
                      row.actor ? userInitials(row.actor.firstName, row.actor.lastName) : "?"
                    }
                    color={avatarColor(row.actor?.id ?? row.id)}
                    src={row.actor?.avatarUrl ?? undefined}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px]">
                      <span className="font-medium">{name}</span> {label(row.action)}
                      {row.metadata?.viaPlatformAdmin ? (
                        <span className="text-muted-foreground"> (as platform admin)</span>
                      ) : null}
                    </div>
                    {extra && (
                      <div className="truncate text-[11.5px] text-muted-foreground">{extra}</div>
                    )}
                  </div>
                  <time
                    className="shrink-0 text-[11.5px] text-muted-foreground"
                    dateTime={row.createdAt}
                  >
                    {new Date(row.createdAt).toLocaleString()}
                  </time>
                </li>
              );
            })}
          </ul>
        )}

        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-[12px] text-muted-foreground">
            <span>
              Page {data.page} of {data.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
