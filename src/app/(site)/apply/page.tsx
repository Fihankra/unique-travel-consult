import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Apply" };

const journey = [
  { title: "Check your eligibility", detail: "Answer a few quick questions. It is free and takes about 3 minutes." },
  { title: "Talk to a counsellor", detail: "We review your answers and contact you with the countries, universities and courses that fit you." },
  { title: "Complete your application", detail: "Create your account, pay the application fee and upload your documents online. We handle the rest." },
];

// Phase 4/5: the paid full application in /portal replaces this page's final step.
export default function ApplyPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="text-4xl font-extrabold sm:text-5xl">How to apply</h1>
      <p className="mt-4 text-lg">Applying with {site.name} starts with a free eligibility check.</p>
      <ol className="mt-10 grid gap-4">
        {journey.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-card border border-line bg-white p-5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand font-display font-extrabold text-ink">{i + 1}</span>
            <div>
              <p className="font-semibold text-ink">{s.title}</p>
              <p className="mt-1 text-sm">{s.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/eligibility" className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink hover:bg-brand-dark">
          Check your eligibility <ArrowRight className="h-4 w-4" />
        </Link>
        <a
          href={whatsappLink(site.whatsapp[0].number, "Hello, I would like to start my study abroad application.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-6 py-3.5 font-semibold text-ink hover:border-ink/40"
        >
          <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> Ask on WhatsApp
        </a>
      </div>
    </section>
  );
}
