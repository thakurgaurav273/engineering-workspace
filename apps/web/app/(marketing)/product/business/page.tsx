import { BusinessProduct } from "@/platform/marketing/product-pages";
import { breadcrumbLd, pageMetadata } from "@/platform/marketing/seo";
import { JsonLd } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "Business app: proposals, quotations, GST invoices and payments",
  description:
    "Manage clients, send proposals and quotations from your own templates, turn accepted quotations into GST invoices, record payments and send signed offer letters.",
  path: "/product/business",
});

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Business app", path: "/product/business" }])} />
      <BusinessProduct />
    </>
  );
}
