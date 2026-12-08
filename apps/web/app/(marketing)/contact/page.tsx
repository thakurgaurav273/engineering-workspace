import { CreditCard, Lock, MessageSquare, ShieldCheck } from "lucide-react";
import { breadcrumbLd, organizationLd, pageMetadata } from "@/platform/marketing/seo";
import { mailto, site } from "@/platform/marketing/site";
import { JsonLd, PageIntro, focusRing } from "@/platform/marketing/ui";
import { cn } from "@grovyn/utils";

export const metadata = pageMetadata({
  title: "Contact",
  description: `Contact ${site.company} about plans and pricing, product support, security reports or privacy requests for ${site.name}.`,
  path: "/contact",
});

const TOPICS = [
  {
    icon: CreditCard,
    title: "Plans and pricing",
    body: "Upgrading, invoices for your plan, or a question about which plan fits.",
    subject: "Plans and pricing",
  },
  {
    icon: MessageSquare,
    title: "Product support",
    body: "Something isn't working, or you're not sure how to do something.",
    subject: "Support request",
  },
  {
    icon: ShieldCheck,
    title: "Security",
    body: "Report a vulnerability or ask about how we protect your data.",
    subject: "Security report",
  },
  {
    icon: Lock,
    title: "Privacy and data requests",
    body: "Access, correct or delete your personal data, or raise a grievance.",
    subject: "Privacy request",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={organizationLd} />
      <JsonLd data={breadcrumbLd([{ name: "Contact", path: "/contact" }])} />
      <PageIntro
        hue="emerald"
        label="Contact"
        title="Talk to us."
        lead="Email is the quickest way to reach us. Pick a topic and your email app opens with the subject filled in."
      />
      <section className="px-5 py-14 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2">
          {TOPICS.map(({ icon: I, title, body, subject }) => (
            <a
              key={title}
              href={mailto(subject)}
              className={cn(
                "group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-foreground/30 md:p-8",
                focusRing,
              )}
            >
              <I className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mk-display mt-4 t-1">{title}</h2>
              <p className="mt-2 t-0 text-foreground/75">{body}</p>
              <span className="mt-5 inline-block t-m1 font-medium underline decoration-foreground/30 underline-offset-4 group-hover:decoration-foreground">
                Email {site.email}
              </span>
            </a>
          ))}
        </div>
        <div className="mx-auto mt-12 max-w-6xl border-t border-border pt-8 t-0 text-foreground/75">
          <div className="font-semibold text-foreground">{site.company}</div>
          <div>{site.location}</div>
          <a href={`mailto:${site.email}`} className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4">
            {site.email}
          </a>
        </div>
      </section>
    </>
  );
}
