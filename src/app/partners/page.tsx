import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, School } from "lucide-react";
import { CtaBand } from "@/components/cta-band";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { getPartnerSchools, type PartnerSchool } from "@/lib/content";
import { destinations } from "@/lib/destinations";
import { studyLevels } from "@/lib/eligibility";

export const metadata: Metadata = {
  title: "Partner universities",
  description: "Universities and colleges Unique Travel Consult works with in the USA, UK, Canada, Australia, Germany, Ireland and Finland.",
};

const levelLabel = (v: string) => studyLevels.find((l) => l.value === v)?.label.replace(/ \(.*\)/, "") ?? v.replace(/_/g, " ");

export default async function PartnersPage() {
  const schools = await getPartnerSchools();
  const byCountry = destinations
    .map((d) => ({ destination: d, schools: schools.filter((s) => s.country === d.slug) }))
    .filter((g) => g.schools.length > 0);

  return (
    <>
      <PageHeader
        title="Partner universities"
        intro="Universities and colleges we work with across our seven destinations. We can also apply to many institutions not listed here, so ask us about any university you have in mind."
      >
        {byCountry.length > 1 && (
          <nav className="mt-8 flex flex-wrap gap-2" aria-label="Countries">
            {byCountry.map(({ destination: d, schools }) => (
              <a key={d.slug} href={`#${d.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-soft">
                <span>{d.flag}</span> {d.shortName} <span className="text-body">({schools.length})</span>
              </a>
            ))}
          </nav>
        )}
      </PageHeader>

      <div className="mx-auto grid max-w-6xl gap-16 px-5 py-16">
        {byCountry.length === 0 && (
          <div className="grid gap-8">
            <EmptyState icon={School} title="Our partner list is on its way">
              We are publishing the universities we work with. In the meantime, choose a country to see why students study there, or take the free eligibility check and we will shortlist universities for you.
            </EmptyState>
            <div className="flex flex-wrap justify-center gap-2">
              {destinations.map((d) => (
                <Link key={d.slug} href={`/destinations/${d.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-soft">
                  <span>{d.flag}</span> {d.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {byCountry.map(({ destination: d, schools }) => (
          <section key={d.slug} id={d.slug} className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="flex items-center gap-3 text-2xl font-extrabold">
                <span className="text-3xl">{d.flag}</span> {d.name}
              </h2>
              <Link href={`/destinations/${d.slug}`} className="text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
                Studying in {d.shortName}
              </Link>
            </div>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {schools.map((s) => (
                <SchoolCard key={s.id} school={s} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <CtaBand title="Not sure which university fits you?" text="Tell us your grades, budget and goals in the free eligibility check, and we will shortlist universities for you." />
    </>
  );
}

function SchoolCard({ school: s }: { school: PartnerSchool }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-card border border-line bg-white">
      <div className="relative aspect-[16/10] bg-brand-soft">
        {s.image ? (
          <Image src={s.image} alt={`${s.name} campus`} fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        ) : (
          <School className="absolute inset-0 m-auto h-10 w-10 text-brand-dark" aria-hidden />
        )}
        {s.logo && (
          <span className="absolute bottom-3 left-3 rounded-lg bg-white/95 p-2 shadow-sm">
            <Image src={s.logo} alt={`${s.name} logo`} width={120} height={48} className="h-8 w-auto max-w-[8rem] object-contain" />
          </span>
        )}
        {s.imageCredit && (
          <span className="absolute right-0 bottom-0 max-w-full truncate rounded-tl bg-black/45 px-1.5 py-0.5 text-[10px] text-white/85">{s.imageCredit}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="font-display text-lg font-bold text-ink">{s.name}</p>
        {s.city && <p className="text-sm">{s.city}</p>}
        {s.description && <p className="mt-3 text-sm leading-relaxed">{s.description}</p>}
        {s.levels.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {s.levels.map((l) => (
              <li key={l} className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-ink">
                {levelLabel(l)}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap gap-4 pt-5 text-sm font-semibold">
          <Link href={`/eligibility?destination=${s.country}`} className="text-ink underline decoration-brand decoration-2 underline-offset-4">
            Check eligibility
          </Link>
          {s.website && (
            <a href={s.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-body hover:text-ink">
              Website <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}
