import Link from "next/link";
import { LegalPage } from "@/platform/marketing/legal";
import { breadcrumbLd, pageMetadata } from "@/platform/marketing/seo";
import { LEGAL_UPDATED, mailto, site } from "@/platform/marketing/site";
import { JsonLd } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "Privacy policy",
  description: `How ${site.company} collects, uses, shares and protects personal data in ${site.name}, and how to exercise your rights.`,
  path: "/privacy",
});

// Plain-language draft. Have it reviewed by a lawyer before relying on it.
const email = (
  <a href={mailto("Privacy request")} className="whitespace-nowrap">
    {site.email}
  </a>
);

const SECTIONS = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <p>
        {site.name} is operated by <strong>{site.company}</strong>, based in {site.location} ("we", "us"). This policy explains
        what personal data we handle when you visit {site.url.replace(/^https?:\/\//, "")} or use the app, why, and the choices
        you have. You can reach us about anything in it at {email}.
      </p>
    ),
  },
  {
    id: "roles",
    title: "Your organization and us",
    body: (
      <>
        <p>
          Most data in {site.name} is added by organizations and their members: check-ins, goals, issues, reviews, client
          records and documents. For that data, your organization decides what is collected and why, and we process it on
          its behalf to run the service. If you have a question about data your employer or team added, ask them first; we'll
          help them answer it.
        </p>
        <p>For your own account, and for visits to our website, we decide how data is used, as described below.</p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <ul>
        <li>
          <strong>Account details:</strong> your name, email address, profile photo if you add one, and your password, which
          we store only as a bcrypt hash.
        </li>
        <li>
          <strong>Organization details:</strong> the organization's name, logo, address, tax details and authorized signatories'
          signatures, when you add them.
        </li>
        <li>
          <strong>Content you create:</strong> check-ins, goals, issues, reviews, recognition, client records, proposals,
          quotations, invoices, payment records and offer letters.
        </li>
        <li>
          <strong>Preferences:</strong> settings such as your time zone, reminder times, theme and notification choices.
        </li>
        <li>
          <strong>Device and usage data:</strong> a push notification token if you turn notifications on, server logs including
          IP addresses, and an audit log of administrative actions in your organization.
        </li>
      </ul>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use it",
    body: (
      <>
        <ul>
          <li>To provide the service: sign you in, show your organization's data, generate documents and PDFs.</li>
          <li>To send the emails and notifications you'd expect, such as invites, reminders and updates on your work.</li>
          <li>To keep the service secure: detect abuse, limit request rates and investigate problems.</li>
          <li>To answer you when you contact us, and to tell you about important changes to the service or these terms.</li>
          <li>To meet legal obligations, such as keeping billing records for paid plans.</li>
        </ul>
        <p>
          We don't sell personal data, we don't show ads, and we don't use your content to train AI models.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "AI invoice drafts",
    body: (
      <p>
        If your organization uses AI invoice drafting, the description you type is sent to our AI provider, Hugging Face, to
        produce a draft. Only that text is sent, and the draft comes back to you to review before anything is saved or sent.
        Organizations that don't use the feature send nothing.
      </p>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <p>We share personal data only with providers that help us run the service, and only what each one needs:</p>
        <ul>
          <li>Resend, to deliver email.</li>
          <li>Google Firebase, to deliver web push notifications.</li>
          <li>Cloudflare R2 or Cloudinary, to store uploaded files.</li>
          <li>Hugging Face, for AI invoice drafts when used.</li>
          <li>Our cloud hosting and database providers, to run the app and store its data.</li>
        </ul>
        <p>
          We may also disclose data when the law requires it, or to protect the rights and safety of our users or the public.
          Some providers may process data outside India; where they do, we rely on the safeguards that Indian law permits.
        </p>
      </>
    ),
  },
  {
    id: "storage",
    title: "Cookies and local storage",
    body: (
      <p>
        We don't use advertising or analytics cookies. To keep you signed in, the app stores sign-in tokens in your browser's
        local storage, along with preferences such as your theme. Signing out removes the tokens.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>
        We keep account and organization data for as long as the account or organization is active. When an organization asks
        us to delete it, or you ask us to delete your account, we delete the data, except what we must keep by law, such as
        billing records. Copies in backups are removed as those backups expire.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>
          Under India's Digital Personal Data Protection Act, 2023 and its rules, you can ask us to:
        </p>
        <ul>
          <li>tell you what personal data we process about you and how;</li>
          <li>correct, complete or update it;</li>
          <li>erase it, where we no longer need it or you withdraw your consent;</li>
          <li>nominate someone to exercise these rights for you in the event of death or incapacity.</li>
        </ul>
        <p>
          Email {email} to make a request. We may need to confirm it's you first. If the data was added by your organization,
          we may ask your organization's admins to act on the request.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect data with hashed passwords, short-lived sessions, organization isolation, access controls, audit logs and
        encryption. Read more on our <Link href="/security">security page</Link>. No system is perfectly secure; if we learn of a
        breach that affects your personal data, we'll tell you and the authorities as the law requires.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: <p>{site.name} is for work and isn't meant for anyone under 18. We don't knowingly collect children's data.</p>,
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        When we change this policy we'll update the date at the top. If a change is significant, we'll also tell you by email or
        in the app before it takes effect.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact and grievances",
    body: (
      <p>
        For questions, requests or complaints about how we handle personal data, email {email}. If you're not satisfied with our
        response, you can complain to the Data Protection Board of India.
      </p>
    ),
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Privacy policy", path: "/privacy" }])} />
      <LegalPage
        title="Privacy policy"
        updated={LEGAL_UPDATED}
        intro={
          <p>
            This policy explains how {site.company} handles personal data in {site.name}. We've written it to be read, not
            skimmed past.
          </p>
        }
        sections={SECTIONS}
      />
    </>
  );
}
