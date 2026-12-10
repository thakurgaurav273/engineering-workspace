import { SIGN_UP, mailto } from "./site";
import {
  HISTORY_DAYS_ON_FREE,
  PLAN_FEATURES,
  PLAN_LIMITS,
  type PlanFeatureKey,
  type PlanKey,
} from "./plan-limits";

const L = PLAN_LIMITS;
const upTo = (k: PlanKey) => `Up to ${L[k].people}`;
const amount = (n: number | null) => (n === null ? "Unlimited" : String(n));
const history = (k: PlanKey) =>
  PLAN_FEATURES[k].includes("fullHistory") ? "Full" : `${HISTORY_DAYS_ON_FREE} days`;
/** One comparison row for an on/off feature, read from the plan definitions. */
const featureRow = (feature: string, key: PlanFeatureKey) => ({
  feature,
  free: PLAN_FEATURES.free.includes(key),
  team: PLAN_FEATURES.team.includes(key),
  business: PLAN_FEATURES.business.includes(key),
});

/**
 * Plans are priced per ORGANIZATION, not per person: one flat monthly price covers everyone up
 * to the plan's people limit, which is how small Indian businesses prefer to buy. Everything the
 * pricing page, its comparison table, its FAQ and its structured data show comes from this file,
 * so this is the only place to edit. Prices are in INR per month, exclusive of GST.
 *
 * There is no in-app billing yet, so paid plans are upgraded by email and invoiced.
 *
 * Limits and per-plan features come from ./plan-limits.ts, which mirrors what the API enforces
 * (apps/api/src/kernel/plans/plans.ts); an API test fails if the two disagree.
 */

export type Plan = {
  key: PlanKey;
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
    people: L.free.people,
    cta: { label: "Create an organization", href: SIGN_UP },
    includesLabel: "Includes",
    features: [
      `${upTo("free")} people`,
      `${L.free.teams} teams and ${L.free.issues} issues`,
      `${L.free.activeGoals} active goals linked to issues`,
      "Daily check-ins with reminders",
      "Weekly self reviews",
      "Recognition and leaderboard",
      `${HISTORY_DAYS_ON_FREE} days of check-in and review history`,
    ],
  },
  {
    key: "team",
    name: "Team",
    tagline: "For teams that also run client work",
    monthly: 999,
    yearly: 799,
    people: L.team.people,
    cta: { label: "Upgrade to Team", href: mailto("Upgrade to the Team plan") },
    highlight: true,
    includesLabel: "Everything in Free, plus",
    features: [
      `${upTo("team")} people`,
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
    people: L.business.people,
    cta: { label: "Upgrade to Business", href: mailto("Upgrade to the Business plan") },
    includesLabel: "Everything in Team, plus",
    features: [
      `${upTo("business")} people`,
      "Custom roles and permissions",
      "Per-person app access",
      "Audit log",
      "AI invoice drafts",
      "Priority email support",
    ],
  },
];

type Cell = boolean | string;
export const COMPARISON: {
  group: string;
  rows: { feature: string; free: Cell; team: Cell; business: Cell }[];
}[] = [
  {
    group: "Engineering",
    rows: [
      { feature: "People", free: upTo("free"), team: upTo("team"), business: upTo("business") },
      {
        feature: "Teams",
        free: amount(L.free.teams),
        team: amount(L.team.teams),
        business: amount(L.business.teams),
      },
      {
        feature: "Issues (archived don't count)",
        free: amount(L.free.issues),
        team: amount(L.team.issues),
        business: amount(L.business.issues),
      },
      {
        feature: "Active goals",
        free: amount(L.free.activeGoals),
        team: amount(L.team.activeGoals),
        business: amount(L.business.activeGoals),
      },
      {
        feature: "Check-in and review history",
        free: history("free"),
        team: history("team"),
        business: history("business"),
      },
      { feature: "Daily check-ins and reminders", free: true, team: true, business: true },
      { feature: "Goals linked to issues and projects", free: true, team: true, business: true },
      { feature: "Cycles and projects", free: true, team: true, business: true },
      { feature: "Weekly self reviews", free: true, team: true, business: true },
      featureRow("Manager reviews with ratings", "managerReviews"),
      { feature: "Recognition and leaderboard", free: true, team: true, business: true },
    ],
  },
  {
    group: "Business",
    rows: [
      featureRow("Clients", "business"),
      featureRow("Proposals and quotations", "business"),
      featureRow("GST invoices and payments", "business"),
      featureRow("Offer letters with signatures", "business"),
      featureRow("Document templates", "business"),
      featureRow("AI invoice drafts", "aiInvoiceDrafts"),
    ],
  },
  {
    group: "Admin and support",
    rows: [
      featureRow("Custom roles and permissions", "rolesAndPermissions"),
      featureRow("Per-person app access", "appAccess"),
      featureRow("Audit log", "auditLog"),
      { feature: "Support", free: "Email", team: "Email", business: "Priority email" },
    ],
  },
];

export const PRICING_FAQ: { q: string; a: string }[] = [
  {
    q: "Is the Free plan really free?",
    a: `Yes. Every Engineering module is included for up to ${L.free.people} people, with limits on teams, issues, goals and history (see the comparison above). There's no time limit and no card needed to sign up.`,
  },
  {
    q: "What happens when we reach a Free limit?",
    a: `Nothing is deleted. You can still see and edit everything you have; you just can't add more teams, issues or goals until you archive some or upgrade. History older than ${HISTORY_DAYS_ON_FREE} days stays stored and reappears as soon as you upgrade.`,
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
    q: `What if we have more than ${L.business.people} people?`,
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
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
