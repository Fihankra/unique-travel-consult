import Link from "next/link";
import { ArrowRight, FileCheck2, Plane } from "lucide-react";
import Image from "next/image";
import { Hero } from "@/components/hero";
import { PartnerStrip } from "@/components/partner-strip";
import { TopPrograms } from "@/components/top-programs";
import { SectionHeading } from "@/components/section";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { destinations } from "@/lib/destinations";
import { requirements, site, steps, whatsappLink } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Hero />

      {/* Destinations */}
      <section id="destinations" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading title="Seven countries, one trusted team" intro="Choose where you want to study and we will match you with the right universities." />
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map((d) => (
            <Link key={d.slug} href={`/destinations/${d.slug}`} className="group overflow-hidden rounded-card border border-line bg-white transition hover:-translate-y-1 hover:border-brand hover:shadow-lg hover:shadow-black/5">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src={d.photo.src} alt={d.photo.alt} fill placeholder="blur" sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink backdrop-blur">{d.flag} {d.city}</span>
              </div>
              <div className="p-6">
                <h3 className="text-lg font-bold">{d.headline}</h3>
                <p className="mt-2 text-sm leading-relaxed">{d.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink">
                  Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Partner universities */}
      <PartnerStrip />

      {/* Top programmes */}
      <TopPrograms />

      {/* How it works */}
      <section className="bg-ink py-24 text-white/70">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">From first chat to first lecture</h2>
          </div>
          <ol className="mt-14 grid gap-6 md:grid-cols-5">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-card border border-white/10 p-5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand font-display font-extrabold text-ink">{i + 1}</span>
                <h3 className="mt-4 font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{s.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Requirements */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="grid items-start gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">Get your documents ready</h2>
            <p className="mt-4 text-lg leading-relaxed">
              These are the documents you will upload with your application. Not sure about one? Message us and we will help.
            </p>
            <Link href="/eligibility" className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white transition hover:bg-ink-dark">
              Check your eligibility <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="grid gap-3">
            {requirements.map((r) => (
              <li key={r.key} className="flex gap-4 rounded-card border border-line bg-white p-4">
                <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-dark" />
                <div>
                  <p className="font-semibold text-ink">{r.title}</p>
                  <p className="text-sm">{r.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[1.75rem] bg-brand px-8 py-12 md:flex-row md:items-center md:px-14">
          <div>
            <h2 className="text-3xl font-extrabold">Ready to study abroad?</h2>
            <p className="mt-2 max-w-xl text-ink/80">Talk to us on WhatsApp for a free consultation, or start your application today.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/eligibility" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white">
              Apply now <Plane className="h-4 w-4" />
            </Link>
            <a href={whatsappLink(site.whatsapp[0].number)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink">
              <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> WhatsApp us
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
