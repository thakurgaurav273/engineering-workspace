import { marketingFontVars } from "@/platform/marketing/fonts";
import { HomeSwitch } from "@/platform/marketing/home-switch";
import { organizationLd, pageMetadata, softwareLd, websiteLd } from "@/platform/marketing/seo";
import { site } from "@/platform/marketing/site";
import { JsonLd } from "@/platform/marketing/ui";

/**
 * `/` is public: the server always renders the marketing landing page (so search engines and
 * link previews see it), and HomeSwitch swaps in the signed-in user's app (`HomeLanding`) on the
 * client. See platform/providers/providers.tsx for why this route is rendered on the server.
 */
export const metadata = {
  ...pageMetadata({
    title: `${site.name}: check-ins, goals, issues and invoicing in one workspace`,
    description: site.description,
    path: "/",
  }),
  // The home page's title is complete on its own; skip the "| brand" template.
  title: { absolute: `${site.name}: check-ins, goals, issues and invoicing in one workspace` },
};

export default function Page() {
  return (
    <>
      <JsonLd data={organizationLd} />
      <JsonLd data={websiteLd} />
      <JsonLd data={softwareLd} />
      {/* display: contents - only provides the marketing font variables, adds no box to the layout. */}
      <div className={`${marketingFontVars} contents`}>
        <HomeSwitch />
      </div>
    </>
  );
}
