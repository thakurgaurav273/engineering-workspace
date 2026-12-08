import type { ReactNode } from "react";

/** Long-form layout for the privacy policy and terms: a sticky contents list beside readable prose. */
export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  return (
    <article className="px-5 py-14 md:py-20">
      <div className="mx-auto max-w-6xl">
        <header className="max-w-[46rem]">
          <h1 className="mk-display mk-h1">{title}</h1>
          <p className="mt-4 t-m1 text-foreground/60">Last updated {updated}</p>
          <div className="mk-lead mt-6 space-y-4 text-foreground/80">{intro}</div>
        </header>
        <div className="mt-14 grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Contents" className="hidden lg:block">
            <div className="sticky top-24">
              <div className="t-m1 font-semibold">Contents</div>
              <ol className="mt-3 space-y-2 t-m1">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="text-foreground/65 hover:text-foreground">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
          <div className="max-w-[46rem] space-y-12">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="mk-display t-1">
                  <span className="mr-2 tabular-nums text-foreground/40">{i + 1}.</span>
                  {s.title}
                </h2>
                <div className="mt-4 space-y-4 t-0 text-foreground/80 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-4 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                  {s.body}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
