import Link from "next/link";
import { LegalPage } from "@/platform/marketing/legal";
import { breadcrumbLd, pageMetadata } from "@/platform/marketing/seo";
import { LEGAL_UPDATED, site } from "@/platform/marketing/site";
import { JsonLd } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "Terms of service",
  description: `The terms for using ${site.name}, operated by ${site.company}: accounts, acceptable use, plans and fees, and liability.`,
  path: "/terms",
});

// Plain-language draft. Have it reviewed by a lawyer before relying on it.
const email = <a href={`mailto:${site.email}`}>{site.email}</a>;

const SECTIONS = [
  {
    id: "agreement",
    title: "Agreeing to these terms",
    body: (
      <p>
        These terms are an agreement between you and <strong>{site.company}</strong> ({site.location}) for the use of {site.name}.
        By creating an account or using the service you accept them. If you use {site.name} for an organization, you confirm
        you're allowed to accept these terms on its behalf, and "you" includes that organization.
      </p>
    ),
  },
  {
    id: "service",
    title: "The service",
    body: (
      <p>
        {site.name} provides apps for running a team (check-ins, goals, issues, reviews and recognition) and its client work
        (clients, proposals, quotations, invoices, payments and offer letters). We improve the service over time and may add,
        change or remove features. If we remove something significant from a paid plan, we'll tell you in advance.
      </p>
    ),
  },
  {
    id: "accounts",
    title: "Accounts",
    body: (
      <ul>
        <li>You must be at least 18 and give accurate information when you sign up.</li>
        <li>Keep your password safe. You're responsible for what happens under your account.</li>
        <li>Tell us straight away at {email} if you think someone else has used your account.</li>
        <li>Organization owners and admins control who joins, which apps they can open and what they can do.</li>
      </ul>
    ),
  },
  {
    id: "content",
    title: "Your content",
    body: (
      <>
        <p>
          You own what you and your organization put into {site.name}. You give us permission to store, process and display it
          only as needed to run the service for you, including generating documents and sending the emails and notifications
          you ask for.
        </p>
        <p>
          You're responsible for your content and for having the right to use it, including client and candidate details you
          add. How we handle personal data is described in our <Link href="/privacy">privacy policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>Don't use {site.name} to:</p>
        <ul>
          <li>break the law, or infringe anyone's rights, including privacy and intellectual property;</li>
          <li>send spam or misleading documents through invites, quotations, invoices or offer letters;</li>
          <li>upload malware, or try to access data or accounts that aren't yours;</li>
          <li>overload, probe or get around the service's limits and security measures;</li>
          <li>copy or reverse engineer the service to build a competing product.</li>
        </ul>
        <p>We may suspend accounts that do any of these, as described below.</p>
      </>
    ),
  },
  {
    id: "fees",
    title: "Plans, fees and taxes",
    body: (
      <ul>
        <li>
          The Free plan costs nothing. Paid plans are a flat monthly price for your organization, up to a number of people, as shown on our <Link href="/pricing">pricing page</Link>.
        </li>
        <li>Paid plans are invoiced in advance for each monthly or yearly period. Prices are in Indian rupees and exclude GST, which is added to the invoice.</li>
        <li>
          Each plan has limits (people, teams, issues, active goals and, on Free, 90 days of check-in and review history). At a
          limit you can keep using and editing everything you have, but can't add more until you make room or upgrade. Moving to
          a smaller plan never deletes your data.
        </li>
        <li>If an invoice stays unpaid after its due date, we may move your organization back to the Free plan.</li>
        <li>We'll give you at least 30 days' notice before a price change affects you.</li>
        <li>Fees already paid aren't refundable, except where the law requires it.</li>
      </ul>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services and AI drafts",
    body: (
      <p>
        Parts of the service rely on providers such as email delivery, push notifications, file storage and, when used, an AI
        model for invoice drafts. AI drafts can be wrong; review every draft before you save or send it. Documents you generate,
        including their tax treatment, are your responsibility. {site.name} doesn't give legal, tax or accounting advice.
      </p>
    ),
  },
  {
    id: "availability",
    title: "Availability",
    body: (
      <p>
        We work to keep {site.name} available and your data safe, but we can't promise the service will be uninterrupted or
        error-free. We may need short maintenance windows, and we'll try to schedule them for quiet hours.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Suspension and ending your account",
    body: (
      <>
        <p>
          You can stop using {site.name} at any time, and ask us to delete your account or organization by emailing {email}.
        </p>
        <p>
          We may suspend or close an account that breaks these terms or puts other users or the service at risk. Unless the
          situation is urgent or the law prevents it, we'll tell you first and give you a chance to fix the problem.
        </p>
      </>
    ),
  },
  {
    id: "disclaimers",
    title: "Disclaimers",
    body: (
      <p>
        Apart from the promises in these terms, the service is provided "as is", without warranties of any kind, to the extent
        the law allows.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <p>
        To the extent the law allows, {site.company} isn't liable for indirect or consequential losses, such as lost profits or
        lost data, and our total liability for any claim is limited to the fees you paid us in the 12 months before the claim.
        Nothing in these terms limits liability that can't be limited by law.
      </p>
    ),
  },
  {
    id: "indemnity",
    title: "Indemnity",
    body: (
      <p>
        You agree to compensate {site.company} for claims and costs arising from your content or from your use of the service
        in breach of these terms or the law.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: <p>These terms are governed by the laws of India. The courts in Mumbai, Maharashtra have jurisdiction over any dispute.</p>,
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        When we change these terms we'll update the date at the top. For significant changes we'll tell you by email or in the
        app at least 30 days before they take effect. Continuing to use the service after that means you accept the new terms.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions about these terms? Email {email}.</p>,
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Terms of service", path: "/terms" }])} />
      <LegalPage
        title="Terms of service"
        updated={LEGAL_UPDATED}
        intro={
          <p>
            These terms cover your use of {site.name}. We've kept them as short and plain as we can; the privacy policy explains
            how we handle personal data.
          </p>
        }
        sections={SECTIONS}
      />
    </>
  );
}
