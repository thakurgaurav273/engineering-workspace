import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/platform/shell/app-shell";
import { PageHeader, PageBody } from "@grovyn/ui/primitives";
import { flags } from "@/shared/lib/flags";
import { useApplication } from "@/platform/registry/application-context";
import { ProposalEditor } from "@/applications/business/components/proposal-editor";
import { BUSINESS, useCan } from "@/platform/plan/permissions";

export function NewProposalPage() {
  const navigate = useRouter();
  const clientId = useSearchParams().get("clientId") ?? undefined;
  const { applications, isLoading } = useApplication();
  const available = applications.some((a) => a.key === "business-operations");
  const canEdit = useCan(BUSINESS.proposalWrite);

  useEffect(() => {
    if (!flags.platformShell) navigate.replace("/");
    else if (!isLoading && !available) navigate.replace("/apps");
    else if (!isLoading && available && !canEdit) navigate.replace("/business/proposals");
  }, [isLoading, available, canEdit, navigate]);

  if (!flags.platformShell || isLoading || !available || !canEdit) return null;

  return (
    <AppShell>
      <PageHeader title="New proposal" description="Business Operations" />
      <PageBody>
        <ProposalEditor initialClientId={clientId} />
      </PageBody>
    </AppShell>
  );
}
