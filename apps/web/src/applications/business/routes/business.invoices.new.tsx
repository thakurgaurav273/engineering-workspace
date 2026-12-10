import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/platform/shell/app-shell";
import { PageHeader, PageBody } from "@grovyn/ui/primitives";
import { flags } from "@/shared/lib/flags";
import { useApplication } from "@/platform/registry/application-context";
import { InvoiceEditor } from "@/applications/business/components/invoice-editor";
import { BUSINESS, useCan } from "@/platform/plan/permissions";

export function NewInvoicePage() {
  const navigate = useRouter();
  const clientId = useSearchParams().get("clientId") ?? undefined;
  const { applications, isLoading } = useApplication();
  const available = applications.some((a) => a.key === "business-operations");
  const canEdit = useCan(BUSINESS.invoiceWrite);

  useEffect(() => {
    if (!flags.platformShell) navigate.replace("/");
    else if (!isLoading && !available) navigate.replace("/apps");
    else if (!isLoading && available && !canEdit) navigate.replace("/business/invoices");
  }, [isLoading, available, canEdit, navigate]);

  if (!flags.platformShell || isLoading || !available || !canEdit) return null;

  return (
    <AppShell>
      <PageHeader title="New invoice" description="Business Operations" />
      <PageBody>
        <InvoiceEditor initialClientId={clientId} />
      </PageBody>
    </AppShell>
  );
}
