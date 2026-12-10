"use client";

import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PLAN_QUERY_KEY } from "@/platform/plan/plan";
import { type ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";
import { OrganizationProvider } from "@/platform/auth/organization-context";
import { ApplicationProvider } from "@/platform/registry/application-context";
import { AdminTenantProvider } from "@/platform/shell/admin-tenant";
import { AuthGuard } from "@/platform/providers/auth-guard";
import { isAuthenticated } from "@/platform/auth/auth";
import { MARKETING_PATHS } from "@/platform/marketing/site";

const MARKETING = new Set<string>(MARKETING_PATHS);

/**
 * Single client provider tree for the whole platform. Mirrors the old TanStack
 * `RootComponent`: one QueryClient, one OrganizationProvider, one ApplicationProvider,
 * one Toaster. App routes render nothing until client mount (auth lives in localStorage, so
 * it must stay off the server render path), exactly like the previous shell.
 *
 * Public marketing routes (MARKETING_PATHS) are the exception: they render on the server, with
 * no providers around them, so search engines and link previews see their content. The one
 * overlap is `/` for a signed-in user, which is their app: after mount it gets the full tree.
 */
export function Providers({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [queryClient] = useState(() => {
    // Plan usage (people, teams, issues, goals) changes with almost any write, so refresh it
    // after every successful mutation. It's one small request and only refetches if in use.
    const client: QueryClient = new QueryClient({
      mutationCache: new MutationCache({
        onSuccess: () => void client.invalidateQueries({ queryKey: PLAN_QUERY_KEY }),
      }),
    });
    return client;
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const signedInHome = pathname === "/" && mounted && isAuthenticated();
  if (MARKETING.has(pathname) && !signedInHome) return <>{children}</>;
  if (!mounted) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <OrganizationProvider>
        <ApplicationProvider>
          <AdminTenantProvider>
            <AuthGuard>{children}</AuthGuard>
            <Toaster position="bottom-right" richColors />
          </AdminTenantProvider>
        </ApplicationProvider>
      </OrganizationProvider>
    </QueryClientProvider>
  );
}
