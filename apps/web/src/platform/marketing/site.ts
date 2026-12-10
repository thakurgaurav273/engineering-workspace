import { brand } from "@/shared/lib/brand";

/**
 * Public-site configuration: the canonical URL, who operates the service, and the marketing
 * routes. NEXT_PUBLIC_* values are inlined at build time, so set them per deployment.
 */
export const site = {
  /** Canonical origin for links, the sitemap and social previews. No trailing slash. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://workspace.rentrik.in").replace(/\/+$/, ""),
  name: brand.name,
  company: "Robin Labs",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "robin_dev@zohomail.in",
  location: "Mumbai, India",
  description:
    "Daily check-ins, goals, reviews, recognition and an issue tracker for your team, with proposals, quotations, invoices and payments for your clients, in one workspace.",
};

export const SIGN_IN = "/login";
export const SIGN_UP = "/login?mode=register";
/** True when this deployment offers the one-click demo login (see platform/auth/login.tsx). */
export const HAS_DEMO = !!(process.env.NEXT_PUBLIC_DEMO_EMAIL && process.env.NEXT_PUBLIC_DEMO_PASSWORD);

/** Every public, server-rendered marketing route. Providers, the auth guard and the sitemap read this. */
export const MARKETING_PATHS = [
  "/",
  "/product/engineering",
  "/product/business",
  "/pricing",
  "/security",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
] as const;

export const NAV = [
  { href: "/product/engineering", label: "Engineering" },
  { href: "/product/business", label: "Business" },
  { href: "/pricing", label: "Pricing" },
  { href: "/security", label: "Security" },
];

export const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/product/engineering", label: "Engineering" },
      { href: "/product/business", label: "Business" },
      { href: "/pricing", label: "Pricing" },
      { href: "/security", label: "Security" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

/** Date shown on the privacy policy and terms. Change it whenever either changes. */
export const LEGAL_UPDATED = "8 December 2026";

export const mailto = (subject: string) => `mailto:${site.email}?subject=${encodeURIComponent(subject)}`;
