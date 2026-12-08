import { SIGN_UP, mailto } from "./site";

/**
 * Plans are priced per ORGANIZATION, not per person: one flat monthly price covers everyone up
 * to the plan's people limit, which is how small Indian businesses prefer to buy. Everything the
 * pricing page, its comparison table, its FAQ and its structured data show comes from this file,
 * so this is the only place to edit. Prices are in INR per month, exclusive of GST.
 *
 * There is no in-app billing yet, so paid plans are upgraded by email and invoiced.
 */

export type Plan = {
  key: "free" | "team" | "business";
  name: string;
  tagline: string;
  /** Flat price for the organization per month, billed monthly; 0 = free. */
  monthly: number;
  /** Flat price for the organization per month, billed yearly (20% less). */
  yearly: number;
  /** How many people can sign in on this plan. */
  people: number;
  cta: { label: string; href: string };
  highlight?: boolean;
  includesLabel: string;
  features: string[];
};

export const YEARLY_DISCOUNT_LABEL = "Save 20%";

export const PLANS: Plan[] = [
  {
    key: "free",
    name: "Free",
    tagline: "All of Engineering, for small teams",
    monthly: 0,
    yearly: 0,
    people: 5,
    cta: { label: "Create an organization", href: SIGN_UP },
    includesLabel: "Includes",
    features: [
      "Up to 5 people",
      "2 teams and 250 issues",
      "5 active goals linked to issues",
      "Daily check-ins with reminders",
      "Weekly self reviews",
      "Recognition and leaderboard",
      "90 days of check-in and review history",
    ],
  },
  {
    key: "team",
    name: "Team",
    tagline: "For teams that also run client work",
    monthly: 999,
    yearly: 799,
    people: 15,
    cta: { label: "Upgrade to Team", href: mailto("Upgrade to the Team plan") },
    highlight: true,
    includesLabel: "Everything in Free, plus",
    features: [
      "Up to 15 people",
      "Unlimited teams, issues and goals",
      "Full check-in and review history",
      "Manager reviews with ratings",
      "Clients, proposals and quotations",
      "GST invoices and payment tracking",
      "Offer letters with signatures",
      "Document templates with your branding",
    ],
  },
  {
    key: "business",
    name: "Business",
    tagline: "For organizations that need control",
    monthly: 2499,
    yearly: 1999,
    people: 50,
    cta: { label: "Upgrade to Business", href: mailto("Upgrade to the Business plan") },
    includesLabel: "Everything in Team, plus",
    features: ["Up to 50 people", "Roles and permissions", "Per-person app access", "Audit log", "AI invoice drafts", "Priority email support"],
  },
];

type Cell = boolean | string;
export const COMPARISON: { group: string; rows: { feature: string; free: Cell; team: Cell; business: Cell }[] }[] = [
  {
    group: "Engineering",
    rows: [
      { feature: "People", free: "Up to 5", team: "Up to 15", business: "Up to 50" },
      { feature: "Teams", free: "2", team: "Unlimited", business: "Unlimited" },
      { feature: "Issues (archived don't count)", free: "250", team: "Unlimited", business: "Unlimited" },
      { feature: "Active goals", free: "5", team: "Unlimited", business: "Unlimited" },
      { feature: "Check-in and review history", free: "90 days", team: "Full", business: "Full" },
      { feature: "Daily check-ins and reminders", free: true, team: true, business: true },
      { feature: "Goals linked to issues and projects", free: true, team: true, business: true },
      { feature: "Cycles and projects", free: true, team: true, business: true },
      { feature: "Weekly self reviews", free: true, team: true, business: true },
      { feature: "Manager reviews with ratings", free: false, team: true, business: true },
      { feature: "Recognition and leaderboard", free: true, team: true, business: true },
    ],
  },
  {
    group: "Business",
    rows: [
      { feature: "Clients", free: false, team: true, business: true },
      { feature: "Proposals and quotations", free: false, team: true, business: true },
      { feature: "GST invoices and payments", free: false, team: true, business: true },
      { feature: "Offer letters with signatures", free: false, team: true, business: true },
      { feature: "Document templates", free: false, team: true, business: true },
      { feature: "AI invoice drafts", free: false, team: false, business: true },
    ],
  },
  {
    group: "Admin and support",
    rows: [
      { feature: "Roles and permissions", free: false, team: false, business: true },
      { feature: "Per-person app access", free: false, team: false, business: true },
      { feature: "Audit log", free: false, team: false, business: true },
      { feature: "Support", free: "Email", team: "Email", business: "Priority email" },
    ],
  },
];

export const PRICING_FAQ: { q: string; a: string }[] = [
  {
    q: "Is the Free plan really free?",
    a: "Yes. Every Engineering module is included for up to 5 people, with limits on teams, issues, goals and history (see the comparison above). There's no time limit and no card needed to sign up.",
  },
  {
    q: "What happens when we reach a Free limit?",
    a: "Nothing is deleted. You can still see and edit everything you have; you just can't add more teams, issues or goals until you archive some or upgrade. History older than 90 days stays stored and reappears as soon as you upgrade.",
  },
  {
    q: "Why one price for the organization instead of per person?",
    a: "So adding a teammate never adds to your bill. Everyone up to the plan's limit is included in the same monthly price.",
  },
  {
    q: "Who counts towards the people limit?",
    a: "Anyone in your organization who can sign in. Clients and candidates you only send documents to don't count.",
  },
  {
    q: "What if we have more than 50 people?",
    a: "Email us and we'll set up a plan for your size.",
  },
  {
    q: "How do I upgrade to a paid plan?",
    a: "Email us from the address you sign in with and tell us the plan. We switch your organization over and send you a GST invoice.",
  },
  {
    q: "Do prices include GST?",
    a: "No. Prices are in Indian rupees per month for the whole organization, and GST is added on the invoice.",
  },
  {
    q: "Is yearly billing cheaper?",
    a: "Yes. Paying yearly costs 20% less than paying month by month.",
  },
  {
    q: "Can I change plans or cancel?",
    a: "Yes, at any time. Changes apply from your next billing period, and if you cancel a paid plan you move back to Free at the end of the period you've paid for.",
  },
  {
    q: "What happens to my data if I leave?",
    a: "Ask us to delete your organization and we'll remove its data, as described in our privacy policy.",
  },
];

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
