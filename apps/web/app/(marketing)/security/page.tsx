import { Activity, Building2, Clock, KeyRound, Lock, ScrollText, ShieldCheck, Upload } from "lucide-react";
import { breadcrumbLd, pageMetadata } from "@/platform/marketing/seo";
import { mailto, site } from "@/platform/marketing/site";
import { ButtonLink, JsonLd, PageIntro } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "Security",
  description: `How ${site.name} protects your account and your organization's data: password hashing, short-lived sessions, organization isolation, access control, audit logs and encryption.`,
  path: "/security",
});

// Each claim here describes what the code does today. Update this list when the implementation changes.
const PRACTICES = [
  {
    icon: KeyRound,
    title: "Passwords are hashed",
    body: "Passwords are hashed with bcrypt at cost factor 12 before they're stored. Nobody, including us, can read your password.",
  },
  {
    icon: Clock,
    title: "Short-lived sessions",
    body: "Sign-in uses an access token that expires after 15 minutes, renewed by a refresh token that lasts 7 days. Signing out clears both from that device.",
  },
  {
    icon: Building2,
    title: "Organizations are kept apart",
    body: "Every record belongs to an organization, and every request is checked against the organization of the person making it.",
  },
  {
    icon: ShieldCheck,
    title: "You control who sees what",
    body: "Owners and admins choose which apps each person can open and what each role may do, and can change it at any time.",
  },
  {
    icon: ScrollText,
    title: "Changes are recorded",
    body: "Administrative actions go into an audit log, so you can see who changed access, roles or settings, and when.",
  },
  {
    icon: Lock,
    title: "Encryption",
    body: "Traffic to the app is encrypted with HTTPS. Secrets we keep on your behalf, such as third-party API keys, are encrypted at rest with AES-256-GCM.",
  },
  {
    icon: Activity,
    title: "Rate limiting",
    body: "The API limits how many requests a client can make each minute, which slows down password guessing and other abuse.",
  },
  {
    icon: Upload,
    title: "Direct, authorized uploads",
    body: "Logos, avatars and signatures go straight from your browser to file storage using a short-lived authorization from our API.",
  },
];

const PROVIDERS = [
  { name: "Resend", use: "Sending email, such as invites, reminders and notifications" },
  { name: "Google Firebase", use: "Web push notifications, for people who turn them on" },
  { name: "Cloudflare R2 or Cloudinary", use: "Storing uploaded files such as logos, avatars and signatures" },
  { name: "Hugging Face", use: "AI invoice drafts, only for organizations that use the feature" },
];

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Security", path: "/security" }])} />
      <PageIntro
        hue="sky"
        label="Security"
        title="Your team's data, handled with care."
        lead={`${site.name} holds your team's work and your clients' invoices. Here's how we protect it, in plain language.`}
      />

      <section className="px-5 py-14 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
          {PRACTICES.map(({ icon: I, title, body }) => (
            <div key={title} className="bg-background p-6 md:p-8">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
                <I className="h-[18px] w-[18px]" />
              </span>
              <h2 className="mk-display mt-4 t-1">{title}</h2>
              <p className="mt-2 max-w-[48ch] t-0 text-foreground/75">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border px-5 py-14 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <h2 className="mk-display mk-h3">Service providers</h2>
            <p className="mt-3 t-0 text-foreground/75">
              We use these providers to run parts of the service. Each one only receives what it needs for its job.
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border">
            <table className="w-full t-m1">
              <thead className="bg-surface text-left">
                <tr>
                  <th className="px-5 py-3 font-semibold">Provider</th>
                  <th className="px-5 py-3 font-semibold">What it's used for</th>
                </tr>
              </thead>
              <tbody>
                {PROVIDERS.map((p) => (
                  <tr key={p.name} className="border-t border-border">
                    <td className="px-5 py-3.5 font-medium">{p.name}</td>
                    <td className="px-5 py-3.5 text-foreground/75">{p.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-t border-border px-5 py-14 md:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-surface p-8 md:flex-row md:items-center md:p-10">
          <div>
            <h2 className="mk-display mk-h4">Found a security issue?</h2>
            <p className="mt-2 max-w-[56ch] t-0 text-foreground/75">
              Email us with the steps to reproduce it. Please give us a chance to fix it before you share it publicly, and
              don't access or change other people's data while testing.
            </p>
          </div>
          <ButtonLink href={mailto("Security report")}>Report an issue</ButtonLink>
        </div>
      </section>
    </>
  );
}
