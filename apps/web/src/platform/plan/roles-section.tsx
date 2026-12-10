"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, CardHeader, Skeleton } from "@grovyn/ui/primitives";
import { Checkbox } from "@grovyn/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@grovyn/ui/components/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@grovyn/ui/components/alert-dialog";
import { api, type Paginated } from "@/shared/lib/api";
import { toastError } from "@/shared/lib/errors";
import { isAuthenticated } from "@/platform/auth/auth";
import { hasFeature, upgradeHref, usePlan } from "./plan";

/** Mirrors CustomRoleView / PermissionGroup in apps/api/src/kernel/authorization/custom-roles. */
interface CustomRole {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
  members: { id: string; name: string | null; email: string }[];
}

interface PermissionGroup {
  application: string;
  applicationName: string;
  resource: string;
  resourceName: string;
  permissions: { key: string; label: string }[];
}

interface OrgUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  isActive: boolean;
}

const ROLES_KEY = ["organizations", "roles"] as const;
const fieldClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20";

/**
 * Settings -> Roles (owner/admin). Owner, Admin and Member stay the base roles; a custom role
 * lets chosen members do specific owner/admin work, such as issuing invoices. Creating and
 * editing roles is on the Business plan; on other plans existing roles are listed but grant
 * nothing until the organization upgrades.
 */
export function RolesSection() {
  const { data: plan } = usePlan();
  const allowed = hasFeature(plan, "rolesAndPermissions");
  const qc = useQueryClient();
  const [editing, setEditing] = useState<CustomRole | "new" | null>(null);
  const [deleting, setDeleting] = useState<CustomRole | null>(null);

  const { data: roles, isLoading } = useQuery<CustomRole[]>({
    queryKey: ROLES_KEY,
    queryFn: () => api.get("/organizations/me/roles"),
    enabled: isAuthenticated(),
  });
  const { data: catalog = [] } = useQuery<PermissionGroup[]>({
    queryKey: [...ROLES_KEY, "catalog"],
    queryFn: () => api.get("/organizations/me/roles/catalog"),
    enabled: isAuthenticated(),
    staleTime: Infinity,
  });

  const labels = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of catalog)
      for (const p of g.permissions) map.set(p.key, `${g.resourceName}: ${p.label}`);
    return map;
  }, [catalog]);

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/organizations/me/roles/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ROLES_KEY });
      toast.success("Role deleted");
      setDeleting(null);
    },
    onError: (e) => toastError(e, "Couldn't delete the role"),
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Roles"
          subtitle="Owners and admins can do everything. Give members a custom role to let them do specific admin work, such as issuing invoices or sending offer letters."
          action={
            allowed ? (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus className="h-3.5 w-3.5" /> New role
              </Button>
            ) : undefined
          }
        />

        {plan && !allowed ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="text-[13px] text-muted-foreground">
              Custom roles are on the Business plan.
              {roles?.length
                ? " The roles below are kept but don't grant anything until you upgrade."
                : ""}
            </div>
            <a
              href={upgradeHref("BUSINESS")}
              className="rounded-md bg-foreground px-3 py-1.5 text-[12.5px] font-semibold text-background hover:opacity-90"
            >
              Upgrade to Business
            </a>
          </div>
        ) : null}

        {isLoading ? (
          <div className="space-y-3 px-5 py-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : !roles?.length ? (
          allowed ? (
            <div className="px-5 py-6 text-[13px] text-muted-foreground">
              No custom roles yet. For example, create an &ldquo;Accountant&rdquo; role that can
              issue invoices and record payments, and give it to the people who handle billing.
            </div>
          ) : null
        ) : (
          <ul className="divide-y divide-border">
            {roles.map((role) => (
              <li
                key={role.id}
                className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium">{role.name}</div>
                  {role.description ? (
                    <div className="mt-0.5 text-[12.5px] text-muted-foreground">
                      {role.description}
                    </div>
                  ) : null}
                  <div className="mt-1.5 text-[12px] text-muted-foreground">
                    {role.permissions.length
                      ? role.permissions.map((p) => labels.get(p) ?? p).join(" · ")
                      : "Grants nothing yet"}
                  </div>
                  <div className="mt-1 text-[12px] text-muted-foreground">
                    {role.members.length
                      ? role.members.map((m) => m.name ?? m.email).join(", ")
                      : "Nobody has this role"}
                  </div>
                </div>
                {allowed ? (
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(role)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(role)}>
                      Delete
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing ? (
        <RoleDialog
          role={editing === "new" ? null : editing}
          catalog={catalog}
          onClose={() => setEditing(null)}
        />
      ) : null}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the {deleting?.name} role?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.members.length
                ? `${deleting.members.length === 1 ? "1 person loses" : `${deleting.members.length} people lose`} what this role lets them do. `
                : ""}
              Their base role stays the same.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleting) remove.mutate(deleting.id);
              }}
            >
              Delete role
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RoleDialog({
  role,
  catalog,
  onClose,
}: {
  role: CustomRole | null;
  catalog: PermissionGroup[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? []);
  const [memberIds, setMemberIds] = useState<string[]>(role?.members.map((m) => m.id) ?? []);

  useEffect(() => {
    setName(role?.name ?? "");
    setDescription(role?.description ?? "");
    setPermissions(role?.permissions ?? []);
    setMemberIds(role?.members.map((m) => m.id) ?? []);
  }, [role]);

  const { data: users } = useQuery<Paginated<OrgUser>>({
    queryKey: ["users", "for-roles"],
    queryFn: () => api.get("/users?limit=100"),
    enabled: isAuthenticated(),
  });
  // Owners and admins already have every permission, so only members are offered.
  const members = (users?.data ?? []).filter((u) => u.role === "MEMBER" && u.isActive);

  const toggle = (list: string[], set: (v: string[]) => void, value: string) =>
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const save = useMutation({
    mutationFn: async () => {
      const body = { name: name.trim(), description: description.trim() || null, permissions };
      const saved = role
        ? await api.patch<CustomRole>(`/organizations/me/roles/${role.id}`, body)
        : await api.post<CustomRole>("/organizations/me/roles", body);
      const before = [...(role?.members.map((m) => m.id) ?? [])].sort().join();
      if ([...memberIds].sort().join() !== before) {
        await api.put(`/organizations/me/roles/${saved.id}/members`, { userIds: memberIds });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ROLES_KEY });
      toast.success(role ? "Role updated" : "Role created");
      onClose();
    },
    onError: (e) => toastError(e, "Couldn't save the role"),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{role ? `Edit ${role.name}` : "New role"}</DialogTitle>
          <DialogDescription>
            Choose what people with this role can do on top of being a member.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="role-name"
                className="mb-1 block text-[12px] font-medium text-muted-foreground"
              >
                Name
              </label>
              <input
                id="role-name"
                value={name}
                maxLength={40}
                placeholder="Accountant"
                onChange={(e) => setName(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label
                htmlFor="role-desc"
                className="mb-1 block text-[12px] font-medium text-muted-foreground"
              >
                Description (optional)
              </label>
              <input
                id="role-desc"
                value={description}
                maxLength={200}
                placeholder="Handles billing"
                onChange={(e) => setDescription(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 text-[12px] font-medium text-muted-foreground">Permissions</div>
            <div className="divide-y divide-border rounded-lg border border-border">
              {catalog.map((group) => (
                <div
                  key={`${group.application}:${group.resource}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5"
                >
                  <div className="text-[13px]">{group.resourceName}</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {group.permissions.map((p) => (
                      <label
                        key={p.key}
                        className="flex cursor-pointer items-center gap-2 text-[12.5px]"
                      >
                        <Checkbox
                          checked={permissions.includes(p.key)}
                          onCheckedChange={() => toggle(permissions, setPermissions, p.key)}
                        />
                        {p.label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-1.5 text-[11.5px] text-muted-foreground">
              Everyone can already view clients and documents. Per-person app access still decides
              who sees the Business app at all.
            </p>
          </div>

          <div>
            <div className="mb-2 text-[12px] font-medium text-muted-foreground">
              People with this role
            </div>
            {members.length ? (
              <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {members.map((u) => (
                  <label
                    key={u.id}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2 text-[13px]"
                  >
                    <Checkbox
                      checked={memberIds.includes(u.id)}
                      onCheckedChange={() => toggle(memberIds, setMemberIds, u.id)}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {`${u.firstName} ${u.lastName}`.trim() || u.email}
                    </span>
                    <span className="truncate text-[12px] text-muted-foreground">{u.email}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-muted-foreground">
                No members to choose from. Owners and admins already have every permission.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : role ? "Save changes" : "Create role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
