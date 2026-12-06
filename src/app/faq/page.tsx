import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { CtaBand } from "@/components/cta-band";
import { PageHeader } from "@/components/page-header";
import { faqGroups } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "Answers to common questions about studying abroad: entry requirements, IELTS, costs and scholarships, proof of funds, student visas, working while you study and more.",
};

// Structured data so search engines can show answers directly.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqGroups.flatMap((g) =>
    g.items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a.join(" ") },
    })),
  ),
};

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <PageHeader
        title="Frequently asked questions"
        intro={
          <>
            Straight answers to the questions students ask us most. Can&apos;t find yours?{" "}
            <Link href="/contact" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
              Ask us directly
            </Link>
            .
          </>
        }
      >
        <nav className="mt-8 flex flex-wrap gap-2" aria-label="FAQ topics">
          {faqGroups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-soft">
              {g.title}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="mx-auto grid max-w-3xl gap-14 px-5 py-16">
        {faqGroups.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-24">
            <h2 className="text-2xl font-extrabold">{g.title}</h2>
            <div className="mt-5 divide-y divide-line rounded-card border border-line bg-white">
              {g.items.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 font-semibold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="mt-0.5 h-5 w-5 shrink-0 text-brand-dark transition group-open:rotate-45" aria-hidden />
                  </summary>
                  <div className="grid gap-3 px-5 pb-5 leading-relaxed">
                    {f.a.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <CtaBand title="Still have a question?" text="Every situation is different. Take the free eligibility check or message us, and we will answer you personally." />
    </>
  );
}
