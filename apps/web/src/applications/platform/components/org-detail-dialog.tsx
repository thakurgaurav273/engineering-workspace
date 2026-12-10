import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Users, Package } from "lucide-react";
import { Badge, Button, Skeleton } from "@grovyn/ui/primitives";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@grovyn/ui/components/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@grovyn/ui/components/alert-dialog";
import { toast } from "sonner";
import { toastError } from "@/shared/lib/errors";
import { api } from "@/shared/lib/api";
import { PLAN_NAMES, type PlanKey } from "@/platform/plan/plan";

// Shared detail + edit + lifecycle view for a tenant/organization, opened from the Tenants and
// Organizations directories. SUPER_ADMIN only (backend enforced). Suspending a tenant blocks its
// users from signing in.

interface OrgDetail {
  id: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "SUSPENDED";
  plan: PlanKey;
  billingCycle: "MONTHLY" | "YEARLY" | null;
  planRenewsAt: string | null;
  description: string | null;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
  userCount: number;
  appCount: number;
}

export function OrgDetailDialog({ orgId, onClose }: { orgId: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const open = !!orgId;
  const [confirmSuspend, setConfirmSuspend] = useState(false);

  const { data: org, isLoading } = useQuery<OrgDetail>({
    queryKey: ["platform", "organization", orgId],
    queryFn: () => api.get(`/platform/organizations/${orgId}`),
    enabled: open,
  });

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  useEffect(() => {
    if (org) {
      setName(org.name ?? "");
      setDescription(org.description ?? "");
    }
  }, [org]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["platform", "organizations"] });
    queryClient.invalidateQueries({ queryKey: ["platform", "organization", orgId] });
  };

  const saveMutation = useMutation({
    mutationFn: (body: { name: string; description: string }) =>
      api.patch(`/platform/organizations/${orgId}`, body),
    onSuccess: () => {
      invalidate();
      toast.success("Organization updated");
    },
    onError: (e: unknown) => toastError(e, "Couldn't update organization"),
  });

  const statusMutation = useMutation({
    mutationFn: (next: "suspend" | "activate") =>
      api.post(`/platform/organizations/${orgId}/${next}`),
    onSuccess: (_res, next) => {
      invalidate();
      toast.success(next === "suspend" ? "Tenant suspended" : "Tenant reactivated");
    },
    onError: (e: unknown) => toastError(e, "Couldn't change status"),
  });

  // Plan: upgrades are agreed by email, then switched here. Takes effect immediately.
  const [plan, setPlan] = useState<PlanKey>("FREE");
  const [cycle, setCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [renewsAt, setRenewsAt] = useState("");
  useEffect(() => {
    if (org) {
      setPlan(org.plan ?? "FREE");
      setCycle(org.billingCycle ?? "MONTHLY");
      setRenewsAt(org.planRenewsAt ? org.planRenewsAt.slice(0, 10) : "");
    }
  }, [org]);
  const planMutation = useMutation({
    mutationFn: () =>
      api.patch(`/platform/organizations/${orgId}/plan`, {
        plan,
        ...(plan !== "FREE" && { billingCycle: cycle, ...(renewsAt && { renewsAt }) }),
      }),
    onSuccess: () => {
      invalidate();
      toast.success(`Plan set to ${PLAN_NAMES[plan]}`);
    },
    onError: (e: unknown) => toastError(e, "Couldn't change the plan"),
  });
  const planDirty =
    !!org &&
    (plan !== org.plan ||
      (plan !== "FREE" &&
        (cycle !== (org.billingCycle ?? "MONTHLY") || renewsAt !== (org.planRenewsAt?.slice(0, 10) ?? ""))));

  const dirty = !!org && (name.trim() !== (org.name ?? "") || description.trim() !== (org.description ?? ""));
  const suspended = org?.status === "SUSPENDED";

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{org?.name ?? "Organization"}</DialogTitle>
            <DialogDescription>{org ? `@${org.slug}` : "Tenant details"}</DialogDescription>
          </DialogHeader>

          {isLoading || !org ? (
            <div className="space-y-3 py-2">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={suspended ? "warning" : "success"}>{suspended ? "Suspended" : "Active"}</Badge>
                <Badge tone="info">{PLAN_NAMES[org.plan ?? "FREE"]}</Badge>
                <Badge tone="neutral"><Users className="h-3 w-3" />{org.memberCount} members</Badge>
                <Badge tone="neutral"><Package className="h-3 w-3" />{org.appCount} apps</Badge>
                <span className="text-[12px] text-muted-foreground">
                  Created {new Date(org.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div>
                <label htmlFor="od-name" className="mb-1 block text-[12px] font-medium text-muted-foreground">Name</label>
                <input
                  id="od-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="mb-2 text-[12px] font-medium text-muted-foreground">Plan</div>
                <div className="grid grid-cols-3 gap-2">
                  <select aria-label="Plan" value={plan} onChange={(e) => setPlan(e.target.value as PlanKey)} className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20">
                    {(Object.keys(PLAN_NAMES) as PlanKey[]).map((k) => (
                      <option key={k} value={k}>{PLAN_NAMES[k]}</option>
                    ))}
                  </select>
                  <select aria-label="Billing" value={cycle} disabled={plan === "FREE"} onChange={(e) => setCycle(e.target.value as "MONTHLY" | "YEARLY")} className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20">
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                  </select>
                  <input aria-label="Paid until" type="date" value={renewsAt} disabled={plan === "FREE"} onChange={(e) => setRenewsAt(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-muted-foreground">Applies immediately. Nothing is deleted on a downgrade.</span>
                  <Button size="sm" variant="secondary" disabled={!planDirty || planMutation.isPending} onClick={() => planMutation.mutate()}>
                    {planMutation.isPending ? "Saving…" : "Change plan"}
                  </Button>
                </div>
              </div>
              <div>
                <label htmlFor="od-desc" className="mb-1 block text-[12px] font-medium text-muted-foreground">Description</label>
                <textarea
                  id="od-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
            {org && (
              <Button
                variant={suspended ? "secondary" : "outline"}
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() => (suspended ? statusMutation.mutate("activate") : setConfirmSuspend(true))}
                className={suspended ? undefined : "text-rose-600 dark:text-rose-400"}
              >
                {suspended ? "Reactivate tenant" : "Suspend tenant"}
              </Button>
            )}
            <Button
              size="sm"
              disabled={!dirty || saveMutation.isPending}
              onClick={() => saveMutation.mutate({ name: name.trim(), description: description.trim() })}
            >
              {saveMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmSuspend} onOpenChange={setConfirmSuspend}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend {org?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Every user in this tenant will be blocked from signing in until it is reactivated.
              Platform super-admins are unaffected. Their data is preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                statusMutation.mutate("suspend");
                setConfirmSuspend(false);
              }}
            >
              Suspend tenant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
