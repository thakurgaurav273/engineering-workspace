import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/platform/shell/app-shell";
import { PageHeader, PageBody } from "@grovyn/ui/primitives";
import { flags } from "@/shared/lib/flags";
import { useApplication } from "@/platform/registry/application-context";
import { OfferLetterEditor } from "@/applications/business/components/offer-letter-editor";
import { BUSINESS, useCan } from "@/platform/plan/permissions";

export function NewOfferLetterPage() {
  const navigate = useRouter();
  const { applications, isLoading } = useApplication();
  const available = applications.some((a) => a.key === "business-operations");
  const canEdit = useCan(BUSINESS.offerLetterWrite);

  useEffect(() => {
    if (!flags.platformShell) navigate.replace("/");
    else if (!isLoading && !available) navigate.replace("/apps");
    else if (!isLoading && available && !canEdit) navigate.replace("/business/offer-letters");
  }, [isLoading, available, canEdit, navigate]);

  if (!flags.platformShell || isLoading || !available || !canEdit) return null;

  return (
    <AppShell>
      <PageHeader title="New offer letter" description="Business Operations" />
      <PageBody>
        <OfferLetterEditor />
      </PageBody>
    </AppShell>
  );
}
