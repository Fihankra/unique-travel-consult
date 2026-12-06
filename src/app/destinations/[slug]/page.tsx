import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, CheckCircle2, Stamp } from "lucide-react";
import { destinations, getDestination } from "@/lib/destinations";

export function generateStaticParams() {
  return destinations.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = getDestination(slug);
  return d ? { title: d.headline, description: d.summary } : {};
}

export default async function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  const { slug } = await params;
  const d = getDestination(slug);
  if (!d) notFound();

  return (
    <>
      <section className="bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <span className="text-5xl">{d.flag}</span>
          <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">{d.headline}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed">{d.summary}</p>
          <Link href={`/apply?destination=${d.slug}`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink hover:bg-brand-dark">
            Apply to study in {d.name} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-20 md:grid-cols-3">
        <div className="rounded-card border border-line p-6 md:col-span-2">
          <h2 className="text-xl font-bold">Why study in {d.name}</h2>
          <ul className="mt-4 grid gap-3">
            {d.highlights.map((h) => (
              <li key={h} className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-brand-dark" /> {h}</li>
            ))}
          </ul>
        </div>
        <div className="grid gap-6">
          <div className="rounded-card border border-line p-6">
            <CalendarDays className="h-5 w-5 text-brand-dark" />
            <h3 className="mt-3 font-bold">Intakes</h3>
            <p className="mt-1 text-sm">{d.intakes}</p>
          </div>
          <div className="rounded-card border border-line p-6">
            <Stamp className="h-5 w-5 text-brand-dark" />
            <h3 className="mt-3 font-bold">Visa</h3>
            <p className="mt-1 text-sm">{d.visa}</p>
          </div>
        </div>
      </section>
    </>
  );
}
