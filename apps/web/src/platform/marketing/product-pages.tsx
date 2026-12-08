"use client";

import {
  Bell,
  Briefcase,
  ClipboardCheck,
  Command,
  FileSignature,
  FileText,
  ListTodo,
  Moon,
  Palette,
  ReceiptText,
  Sparkles,
  SquareKanban,
  Target,
  Upload,
  Users,
  WandSparkles,
} from "lucide-react";
import { AlsoIncluded, type Feature, FeatureRow } from "./feature-row";
import {
  CheckInFeed,
  ClientsPanel,
  GoalPanel,
  InvoicePreview,
  IssuesBoard,
  OfferLetterPanel,
  QuotePanel,
  RecognitionFeed,
  ReviewPanel,
} from "./product-ui";
import { SIGN_IN, SIGN_UP } from "./site";
import { ButtonLink, CtaBand, PageIntro } from "./ui";

/* ---------------------------------------------------------------- /product/engineering */

const ENGINEERING: Feature[] = [
  {
    hue: "emerald",
    icon: ClipboardCheck,
    name: "Check-ins",
    title: "A daily check-in that takes two minutes.",
    body: "Each person writes what they worked on, picks On track, Blocked or Completed, and notes anything in their way. Leads read one feed instead of running a standup.",
    points: [
      "The whole team's status at a glance",
      "Blockers called out the morning they happen",
      "A reminder at each person's chosen time, in their own time zone",
    ],
    Panel: CheckInFeed,
  },
  {
    hue: "amber",
    icon: Target,
    name: "Goals",
    title: "Goals that move when the work moves.",
    body: "Link a goal to issues or whole projects and its progress follows them as they close. A goal with nothing linked keeps a progress slider you set by hand.",
    points: ["Team and personal goals, each with an owner and a due date", "Progress from linked issues and projects", "Every goal's status in one list"],
    Panel: GoalPanel,
  },
  {
    hue: "indigo",
    icon: SquareKanban,
    name: "Issues",
    title: "An issue tracker sized for your team.",
    body: "Each team gets its own identifiers like ENG-42, its own workflow states and its own labels. Plan work in cycles, group it into projects, and split big issues into sub-issues.",
    points: ["Priorities, labels, assignees and due dates", "Cycles and projects with progress", "Find any issue, goal or person with ⌘K"],
    Panel: IssuesBoard,
  },
  {
    hue: "rose",
    icon: FileText,
    name: "Reviews",
    title: "Weekly reviews, written while the week is fresh.",
    body: "People write a short self review of their wins, challenges and what they learned. Managers add what went well, feedback for next week, and a rating from 1 to 5.",
    points: ["Self and manager reviews every week", "Ratings from Below expectations to Outstanding", "A weekly reminder so nobody forgets"],
    Panel: ReviewPanel,
  },
  {
    hue: "violet",
    icon: Sparkles,
    name: "Recognition",
    title: "Thank people where the team can see it.",
    body: "Recognize a teammate with a title and a short note. It goes to the team feed, and the leaderboard shows who's been recognized most this month.",
    points: ["A recognition feed for the whole team", "A monthly leaderboard", "Share to the feed automatically, or choose each time"],
    Panel: RecognitionFeed,
  },
];

export function EngineeringProduct() {
  return (
    <>
      <PageIntro
        hue="indigo"
        label="Engineering app"
        title="Run your engineering team without the status meetings."
        lead="Check-ins, goals, issues, reviews and recognition share the same people and the same work, so a goal knows which issues move it and a review can point at what someone shipped."
      >
        <ButtonLink href={SIGN_UP}>Create an organization</ButtonLink>
        <ButtonLink href="/pricing" variant="secondary">
          See pricing
        </ButtonLink>
      </PageIntro>
      {ENGINEERING.map((f, i) => (
        <FeatureRow key={f.name} feature={f} reverse={i % 2 === 1} />
      ))}
      <AlsoIncluded
        title="Also in the Engineering app"
        items={[
          { icon: ListTodo, name: "My Work", body: "Everything assigned to you across teams, in one list." },
          { icon: Users, name: "People and teams", body: "A directory with profiles, and teams with their own members, labels and workflow." },
          { icon: Command, name: "Search everywhere", body: "Press ⌘K to jump to any person, goal, check-in or issue." },
          { icon: Bell, name: "Notifications", body: "Web push and email for reminders and updates on your work." },
          { icon: Moon, name: "Light and dark", body: "Both themes, following your system setting or your choice." },
          { icon: Briefcase, name: "Business next door", body: "Proposals, invoices and payments in the Business app, under the same sign-in." },
        ]}
      />
      <CtaBand />
    </>
  );
}

/* ---------------------------------------------------------------- /product/business */

const BUSINESS: Feature[] = [
  {
    hue: "teal",
    icon: Briefcase,
    name: "Clients",
    title: "Every client, with everything you've sent them.",
    body: "Keep contacts, addresses and tax details for each client. Their page lists every proposal, quotation and invoice, and what they still owe.",
    points: ["Contacts, addresses and GSTIN per client", "Every document on the client's page", "Outstanding balance at a glance"],
    Panel: ClientsPanel,
  },
  {
    hue: "sky",
    icon: FileText,
    name: "Proposals and quotations",
    title: "From proposal to accepted quotation.",
    body: "Write proposals and quotations from templates with your logo and terms. Follow each one from sent to approved or accepted, and turn an accepted quotation into an invoice in one step.",
    points: ["Templates you set up once and reuse", "Status from draft to accepted", "Quotation to invoice in one step"],
    Panel: QuotePanel,
  },
  {
    hue: "emerald",
    icon: ReceiptText,
    name: "Invoices and payments",
    title: "GST invoices, and who has paid.",
    body: "Invoices carry your GSTIN, line items and tax, and download as PDF. Record full or part payments against them and the outstanding balance updates on its own.",
    points: ["PDF invoices from your templates", "Full and part payments, with the method used", "AI drafts from a one-line description, when turned on"],
    Panel: InvoicePreview,
  },
  {
    hue: "rose",
    icon: FileSignature,
    name: "Offer letters",
    title: "Offer letters, signed and sent.",
    body: "Generate an offer letter from a template, fill in the role, pay and joining date, and add an authorized signatory's signature before you send it.",
    points: ["Role, compensation and joining date filled in", "Signature from an authorized signatory", "Draft and sent status for every letter"],
    Panel: OfferLetterPanel,
  },
];

export function BusinessProduct() {
  return (
    <>
      <PageIntro
        hue="teal"
        label="Business app"
        title="Quotes, invoices and payments, next to the work."
        lead="Keep every client in one place, send proposals and quotations from your own templates, turn an accepted quotation into a GST invoice, and record payments as they arrive."
      >
        <ButtonLink href={SIGN_UP}>Create an organization</ButtonLink>
        <ButtonLink href={SIGN_IN} variant="secondary">
          Sign in
        </ButtonLink>
      </PageIntro>
      {BUSINESS.map((f, i) => (
        <FeatureRow key={f.name} feature={f} reverse={i % 2 === 1} />
      ))}
      <AlsoIncluded
        title="Also in the Business app"
        items={[
          { icon: Palette, name: "Your branding", body: "Your logo, address and tax details on every document." },
          { icon: Upload, name: "Signatures", body: "Upload a signature for each authorized signatory once and reuse it." },
          { icon: WandSparkles, name: "AI invoice drafts", body: "Describe the work in a sentence and get a draft to review and edit." },
          { icon: ReceiptText, name: "Payments dashboard", body: "What came in, what's outstanding, and from whom." },
          { icon: FileText, name: "Template editor", body: "Edit the HTML of each template and preview it with sample data." },
          { icon: Users, name: "Shared with your team", body: "Give finance access to Business without opening Engineering, or both." },
        ]}
      />
      <CtaBand title="Send your next invoice from here." lead="Set up your organization, add your logo and tax details, and create your first client." />
    </>
  );
}
