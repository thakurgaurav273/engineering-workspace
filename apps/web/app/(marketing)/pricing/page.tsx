import { PricingPage } from "@/platform/marketing/pricing-page";
import { PRICING_FAQ } from "@/platform/marketing/pricing";
import { breadcrumbLd, pageMetadata, softwareLd } from "@/platform/marketing/seo";
import { JsonLd } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "Pricing",
  description:
    "Free for up to 5 people. Team and Business plans add the Business and Admin apps at one flat monthly price per organization, in INR, with 20% off yearly billing.",
  path: "/pricing",
});

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: PRICING_FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function Page() {
  return (
    <>
      <JsonLd data={faqLd} />
      <JsonLd data={softwareLd} />
      <JsonLd data={breadcrumbLd([{ name: "Pricing", path: "/pricing" }])} />
      <PricingPage />
    </>
  );
}
