import Link from "next/link";
import { ArrowRight, CheckCircle2, GraduationCap, FileCheck2, Plane } from "lucide-react";
import { SectionHeading } from "@/components/section";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { destinations } from "@/lib/destinations";
import { requirements, site, steps, whatsappLink } from "@/lib/site";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold uppercase tracking-widest text-ink">
              <GraduationCap className="h-4 w-4" /> Study abroad consultants
            </p>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-6xl">
              Study in America, Canada, Australia &amp; the UK.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed">
              We guide you from choosing a university to landing with your student visa. One simple online application,
              and a team that follows up for you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/apply" className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink transition hover:bg-brand-dark">
                Start your application <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={whatsappLink(site.whatsapp[0].number)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-6 py-3.5 font-semibold text-ink transition hover:border-ink/40"
              >
                <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> Free consultation
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-[2.5rem] bg-brand" aria-hidden />
            <div className="relative rounded-card border border-line bg-white p-7 shadow-xl shadow-black/5">
              <p className="text-sm font-semibold text-ink">Where would you like to study?</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {destinations.map((d) => (
                  <Link
                    key={d.slug}
                    href={`/destinations/${d.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-soft"
                  >
                    <span className="text-2xl">{d.flag}</span> {d.name}
                  </Link>
                ))}
              </div>
              <div className="mt-6 rounded-xl bg-surface p-4">
                <p className="text-xs font-bold uppercase tracking-widest text-ink">What you need</p>
                <ul className="mt-3 grid gap-2 text-sm">
                  {requirements.slice(0, 4).map((r) => (
                    <li key={r.key} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-brand-dark" /> {r.title}
                    </li>
                  ))}
                </ul>
                <Link href="/requirements" className="mt-3 inline-block text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
                  See all requirements
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section id="destinations" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading eyebrow="Destinations" title="Four countries, one trusted team" intro="Choose where you want to study and we will match you with the right universities." />
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map((d) => (
            <Link key={d.slug} href={`/destinations/${d.slug}`} className="group rounded-card border border-line bg-white p-6 transition hover:-translate-y-1 hover:border-brand hover:shadow-lg hover:shadow-black/5">
              <span className="text-4xl">{d.flag}</span>
              <h3 className="mt-4 text-lg font-bold">{d.headline}</h3>
              <p className="mt-2 text-sm leading-relaxed">{d.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink">
                Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-ink py-24 text-white/70">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">How it works</p>
            <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">From first chat to first lecture</h2>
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
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-dark">Requirements</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Get your documents ready</h2>
            <p className="mt-4 text-lg leading-relaxed">
              These are the documents you will upload with your application. Not sure about one? Message us and we will help.
            </p>
            <Link href="/apply" className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white transition hover:bg-black/80">
              Start your application <ArrowRight className="h-4 w-4" />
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
            <Link href="/apply" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white">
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
