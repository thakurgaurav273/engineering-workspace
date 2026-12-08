import { EngineeringProduct } from "@/platform/marketing/product-pages";
import { breadcrumbLd, pageMetadata } from "@/platform/marketing/seo";
import { JsonLd } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "Engineering app: check-ins, goals, issues, reviews and recognition",
  description:
    "Daily async check-ins, goals that track linked issues, an issue tracker with cycles and projects, weekly reviews with ratings, and team recognition, in one app.",
  path: "/product/engineering",
});

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Engineering app", path: "/product/engineering" }])} />
      <EngineeringProduct />
    </>
  );
}
