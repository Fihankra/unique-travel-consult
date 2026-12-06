import { PageHeader } from "./page-header";

export type LegalSection = { title: string; body: React.ReactNode };

export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <>
      <PageHeader title={title} intro={`Last updated ${updated}`} />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[16rem_1fr]">
        <nav className="hidden self-start lg:sticky lg:top-24 lg:block" aria-label="On this page">
          <ol className="grid gap-2 text-sm">
            {sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`} className="hover:text-ink">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl">
          <div className="grid gap-4 text-lg leading-relaxed">{intro}</div>
          {sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} className="mt-12 scroll-mt-24">
              <h2 className="text-2xl font-extrabold">
                {i + 1}. {s.title}
              </h2>
              <div className="mt-4 grid gap-4 leading-relaxed [&_a]:font-semibold [&_a]:text-ink [&_a]:underline [&_a]:decoration-brand [&_a]:decoration-2 [&_a]:underline-offset-4 [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:marker:text-brand-dark">
                {s.body}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
