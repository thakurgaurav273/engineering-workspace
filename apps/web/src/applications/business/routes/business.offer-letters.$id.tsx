import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Send, Copy, Trash2, Check, X, Ban, Eye, Download } from "lucide-react";
import { toast } from "sonner";
import { toastError } from "@/shared/lib/errors";
import { AppShell } from "@/platform/shell/app-shell";
import { PageBody, Card, Button } from "@grovyn/ui/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@grovyn/ui/components/dialog";
import { BusinessDocumentStatusBadge } from "@/applications/business/components/document-status-badge";
import { ConfirmDialog } from "@/applications/business/components/confirm-dialog";
import { OfferLetterEditor } from "@/applications/business/components/offer-letter-editor";
import { money } from "@/applications/business/lib/business-format";
import { flags } from "@/shared/lib/flags";
import { useApplication } from "@/platform/registry/application-context";
import {
  useOfferLetter,
  useOfferLetterMutations,
  useOfferLetterPreview,
  openOfferLetterPdf,
  EMPLOYMENT_TYPE_LABELS,
  type OfferLetter,
} from "@/applications/business/lib/business-offer-letters";
import { DocumentPdfPreview } from "@/applications/business/components/document-pdf-preview";
import { BUSINESS, useCan } from "@/platform/plan/permissions";

type Action = "send" | "accept" | "reject" | "cancel" | "delete" | "duplicate";

const COPY: Record<Action, { title: string; description: string; confirmLabel: string }> = {
  send: {
    title: "Send this offer letter?",
    description:
      "The offer letter will be emailed to the candidate, a permanent offer number reserved, and it will be locked. If the email can't be delivered it stays a draft.",
    confirmLabel: "Send",
  },
  accept: {
    title: "Mark as accepted?",
    description: "Records the candidate's acceptance of this offer.",
    confirmLabel: "Accept",
  },
  reject: {
    title: "Mark as rejected?",
    description: "Records that the candidate declined this offer.",
    confirmLabel: "Reject",
  },
  cancel: {
    title: "Cancel this offer letter?",
    description: "The offer stays visible but is marked cancelled.",
    confirmLabel: "Cancel offer",
  },
  delete: {
    title: "Delete this draft?",
    description: "This draft will be permanently deleted.",
    confirmLabel: "Delete",
  },
  duplicate: {
    title: "Duplicate this offer letter?",
    description: "A new editable draft will be created.",
    confirmLabel: "Duplicate",
  },
};

export function OfferLetterDetailPage({ id }: { id: string }) {
  const navigate = useRouter();
  const { applications, isLoading: appsLoading } = useApplication();
  const available = applications.some((a) => a.key === "business-operations");
  const canEdit = useCan(BUSINESS.offerLetterWrite);
  const canSend = useCan(BUSINESS.offerLetterSend);
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!flags.platformShell) navigate.replace("/");
    else if (!appsLoading && !available) navigate.replace("/apps");
  }, [appsLoading, available, navigate]);

  const enabled = flags.platformShell && available;
  const { data: offer, isLoading, isError } = useOfferLetter(enabled ? id : undefined);
  const preview = useOfferLetterPreview(id, enabled && previewOpen);
  const m = useOfferLetterMutations();

  if (!flags.platformShell || appsLoading || !available) return null;

  const isDraft = offer?.status === "DRAFT";
  const pending =
    m.send.isPending ||
    m.accept.isPending ||
    m.reject.isPending ||
    m.cancel.isPending ||
    m.duplicate.isPending ||
    m.remove.isPending;

  const runConfirm = () => {
    if (!offer || !confirm) return;
    const done = (msg: string, go?: boolean) => () => {
      toast.success(msg);
      setConfirm(null);
      if (go) navigate.push("/business/offer-letters");
    };
    const err = (msg: string) => (e: unknown) => toastError(e, msg);
    if (confirm === "send")
      m.send.mutate(offer.id, {
        onSuccess: done(`Offer letter emailed to ${offer.candidateEmail}`),
        onError: err("Couldn't send - offer letter stays a draft"),
      });
    else if (confirm === "accept")
      m.accept.mutate(offer.id, {
        onSuccess: done("Marked accepted"),
        onError: err("Couldn't update"),
      });
    else if (confirm === "reject")
      m.reject.mutate(offer.id, {
        onSuccess: done("Marked rejected"),
        onError: err("Couldn't update"),
      });
    else if (confirm === "cancel")
      m.cancel.mutate(offer.id, {
        onSuccess: done("Offer cancelled"),
        onError: err("Couldn't cancel"),
      });
    else if (confirm === "delete")
      m.remove.mutate(offer.id, {
        onSuccess: done("Draft deleted", true),
        onError: err("Couldn't delete"),
      });
    else if (confirm === "duplicate")
      m.duplicate.mutate(offer.id, {
        onSuccess: (o: OfferLetter) => {
          toast.success("Draft created");
          setConfirm(null);
          navigate.push(`/business/offer-letters/${o.id}`);
        },
        onError: err("Couldn't duplicate"),
      });
  };

  return (
    <AppShell>
      <PageBody>
        <Link
          href="/business/offer-letters"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Offer Letters
        </Link>

        {isLoading ? (
          <div className="grid place-items-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : isError || !offer ? (
          <Card className="p-6 text-[13px] text-muted-foreground">Offer letter not found.</Card>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-semibold tracking-tight">
                  {offer.number ?? offer.candidateName}
                </h1>
                <BusinessDocumentStatusBadge status={offer.status} />
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => setPreviewOpen(true)}>
                  <Eye className="h-3.5 w-3.5" /> Preview
                </Button>
                {isDraft ? (
                  <>
                    {canSend ? (
                      <Button onClick={() => setConfirm("send")}>
                        <Send className="h-3.5 w-3.5" /> Send
                      </Button>
                    ) : null}
                    {canEdit ? (
                      <Button variant="outline" onClick={() => setConfirm("delete")}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    ) : null}
                  </>
                ) : canEdit ? (
                  <>
                    {offer.status === "SENT" ? (
                      <>
                        <Button onClick={() => setConfirm("accept")}>
                          <Check className="h-3.5 w-3.5" /> Accept
                        </Button>
                        <Button variant="outline" onClick={() => setConfirm("reject")}>
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </>
                    ) : null}
                    {offer.status === "SENT" || offer.status === "ACCEPTED" ? (
                      <Button variant="outline" onClick={() => setConfirm("cancel")}>
                        <Ban className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    ) : null}
                    <Button variant="secondary" onClick={() => setConfirm("duplicate")}>
                      <Copy className="h-3.5 w-3.5" /> Duplicate
                    </Button>
                  </>
                ) : null}
              </div>
            </div>

            {isDraft ? <OfferLetterEditor offer={offer} /> : <ReadOnlyOffer offer={offer} />}
          </>
        )}
      </PageBody>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(v) => !v && setConfirm(null)}
        pending={pending}
        title={confirm ? COPY[confirm].title : ""}
        description={confirm ? COPY[confirm].description : ""}
        confirmLabel={confirm ? COPY[confirm].confirmLabel : "Confirm"}
        onConfirm={runConfirm}
      />

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Preview - exactly what the candidate receives</DialogTitle>
          </DialogHeader>
          {preview.isLoading ? (
            <div className="grid place-items-center py-16 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : preview.isError || !preview.data ? (
            <div className="py-10 text-center text-[13px] text-muted-foreground">
              Couldn’t render the preview.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-[12px]">
                <span className="min-w-0 flex-1 truncate">
                  <span className="text-muted-foreground">To:</span> {preview.data.to}
                  <span className="mx-2 text-border">·</span>
                  <span className="text-muted-foreground">Subject:</span> {preview.data.subject}
                </span>
                <Button
                  variant="outline"
                  onClick={() =>
                    openOfferLetterPdf(id).catch((e) => toastError(e, "Couldn't generate the PDF"))
                  }
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
              </div>
              <DocumentPdfPreview
                path={`/business/offer-letters/${id}/pdf`}
                title="Offer letter preview"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function ReadOnlyOffer({ offer }: { offer: OfferLetter }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card className="p-4">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Candidate
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 text-[13px]">
            <Meta label="Name" value={offer.candidateName} />
            <Meta label="Email" value={offer.candidateEmail} />
            <Meta label="Phone" value={offer.candidatePhone} />
            <Meta label="Address" value={offer.candidateAddress} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Role
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 text-[13px]">
            <Meta label="Position" value={offer.position} />
            <Meta label="Designation" value={offer.designation} />
            <Meta label="Department" value={offer.department} />
            <Meta label="Reporting manager" value={offer.reportingManager} />
            <Meta label="Employment type" value={EMPLOYMENT_TYPE_LABELS[offer.employmentType]} />
            <Meta label="Work location" value={offer.workLocation} />
            <Meta label="Start date" value={offer.startDate?.slice(0, 10)} />
          </div>
        </Card>
        {offer.termsAndConditions || offer.additionalNotes ? (
          <Card className="p-4 text-[13px] leading-relaxed">
            {offer.termsAndConditions ? (
              <div className="mb-2 whitespace-pre-wrap">
                <span className="text-muted-foreground">Terms & conditions: </span>
                {offer.termsAndConditions}
              </div>
            ) : null}
            {offer.additionalNotes ? (
              <div className="whitespace-pre-wrap">
                <span className="text-muted-foreground">Additional notes: </span>
                {offer.additionalNotes}
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>
      <div className="space-y-4">
        <Card className="p-4">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Compensation
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 text-[13px]">
            <Meta label="Base salary" value={money(offer.baseSalary, offer.currency)} />
            <Meta
              label="Variable pay"
              value={offer.variablePay != null ? money(offer.variablePay, offer.currency) : null}
            />
            <Meta label="Benefits" value={offer.benefits} />
          </div>
          {offer.salaryBreakdown ? (
            <p className="mt-2 whitespace-pre-wrap text-[12.5px] text-muted-foreground">
              {offer.salaryBreakdown}
            </p>
          ) : null}
        </Card>
        <Card className="p-4">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Details
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 text-[13px]">
            <Meta label="Offer date" value={offer.offerDate?.slice(0, 10)} />
            <Meta label="Valid until" value={offer.validUntil?.slice(0, 10)} />
            <Meta label="Notice period" value={offer.noticePeriod} />
            <Meta label="Probation" value={offer.probationPeriod} />
          </div>
        </Card>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value?: string | null }) {
  return (
    <>
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value || "-"}</span>
    </>
  );
}
