import { breadcrumbLd, organizationLd, pageMetadata } from "@/platform/marketing/seo";
import { site } from "@/platform/marketing/site";
import { CtaBand, JsonLd, PageIntro } from "@/platform/marketing/ui";

export const metadata = pageMetadata({
  title: "About",
  description: `${site.name} is built by ${site.company}, a software studio in ${site.location}, for teams that do the work and send the invoice.`,
  path: "/about",
});

const PRINCIPLES = [
  {
    title: "One place, not five tools",
    body: "Check-ins, goals, issues, reviews and invoices share the same people and the same work, so nobody copies numbers between apps on a Friday afternoon.",
  },
  {
    title: "Plain screens",
    body: "Every screen should make sense the first time you open it. We'd rather leave a feature out than make the common path harder.",
  },
  {
    title: "Your data stays yours",
    body: "We don't sell data and we don't run ads. Your organization's data is used to run your workspace and nothing else.",
  },
  {
    title: "Small, steady releases",
    body: "We ship improvements often and in small pieces, so changes are easy to notice, easy to learn, and easy to undo if they're wrong.",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={organizationLd} />
      <JsonLd data={breadcrumbLd([{ name: "About", path: "/about" }])} />
      <PageIntro
        hue="violet"
        label="About"
        title="Built for teams that do the work and send the invoice."
        lead={`${site.name} is made by ${site.company}, a small software studio in ${site.location}.`}
      />
      <section className="px-5 py-14 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 className="mk-display mk-h3">Why we built it</h2>
          <div className="mk-lead max-w-[60ch] space-y-5 text-foreground/80">
            <p>
              Small engineering teams and studios usually run on a standup, an issue tracker, a goals spreadsheet, a review
              document and a separate invoicing tool. Each one knows a little, none of them talk to each other, and someone
              ends up stitching them together by hand.
            </p>
            <p>
              {site.name} puts that work in one workspace. Goals move when their issues close, reviews sit alongside the week
              they describe, and the quotation for a client is one step away from the invoice that follows it.
            </p>
          </div>
        </div>
      </section>
      <section className="border-t border-border px-5 py-14 md:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="mk-display mk-h3">How we work</h2>
          <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="border-t-2 border-foreground pt-5">
                <h3 className="mk-display t-1">{p.title}</h3>
                <p className="mt-2 max-w-[52ch] t-0 text-foreground/75">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
