import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/lib/api";
import { getStoredAuth, isAuthenticated } from "@/platform/auth/auth";

/**
 * What the signed-in person may do beyond their base role. Owners and admins can do every
 * org action; a member can do the ones their organization's custom roles grant them (Business
 * plan, see Settings -> Roles). The API is the real guard (RolesGuard); this only decides which
 * buttons to show.
 */
export interface MyRoles {
  roles: { id: string; name: string }[];
  /** Permission keys the person's custom roles grant, e.g. "business-operations:invoice:issue". */
  grants: string[];
}

export const MY_ROLES_QUERY_KEY = ["organizations", "roles", "mine"] as const;

/** Permission keys for the Business app, as the API declares them (business-operations.manifest.ts). */
export const BUSINESS = {
  clientWrite: "business-operations:client:write",
  companyWrite: "business-operations:company:write",
  invoiceWrite: "business-operations:invoice:write",
  invoiceIssue: "business-operations:invoice:issue",
  quotationWrite: "business-operations:quotation:write",
  quotationIssue: "business-operations:quotation:issue",
  proposalWrite: "business-operations:proposal:write",
  proposalSend: "business-operations:proposal:send",
  offerLetterWrite: "business-operations:offer-letter:write",
  offerLetterSend: "business-operations:offer-letter:send",
  paymentWrite: "business-operations:payment:write",
  numberingWrite: "business-operations:document-numbering:write",
  taxWrite: "business-operations:tax:write",
  templateWrite: "business-operations:document-template:write",
} as const;

const isOwnerOrAdmin = () => {
  const role = getStoredAuth()?.user?.role;
  return role === "OWNER" || role === "ADMIN";
};

export function useMyRoles() {
  const admin = isOwnerOrAdmin();
  return useQuery<MyRoles>({
    queryKey: MY_ROLES_QUERY_KEY,
    queryFn: () => api.get("/organizations/me/roles/mine"),
    // Owners and admins already have every grantable permission.
    enabled: isAuthenticated() && !admin,
    staleTime: 60_000,
  });
}

/** True when the person is an owner/admin or a custom role grants any of `permissions`. */
export function useCan(...permissions: string[]): boolean {
  const { data } = useMyRoles();
  if (isOwnerOrAdmin()) return true;
  return permissions.some((p) => data?.grants.includes(p) ?? false);
}
