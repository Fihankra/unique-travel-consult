import type { Metadata } from "next";
import Image from "next/image";
import { MessageSquareQuote, Quote, Star } from "lucide-react";
import { CtaBand } from "@/components/cta-band";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { getTestimonials } from "@/lib/content";
import { destinations } from "@/lib/destinations";

export const metadata: Metadata = {
  title: "Student stories",
  description: "What students say about studying abroad with Unique Travel Consult.",
};

export default async function TestimonialsPage() {
  const testimonials = await getTestimonials();

  return (
    <>
      <PageHeader title="Student stories" intro="Hear from students we have helped to study abroad, in their own words." />

      <div className="mx-auto max-w-6xl px-5 py-16">
        {testimonials.length === 0 ? (
          <EmptyState icon={MessageSquareQuote} title="Stories coming soon">
            We are collecting stories from our students. If we helped you, we would love to hear from you on WhatsApp.
          </EmptyState>
        ) : (
          <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>li]:mb-5">
            {testimonials.map((t) => {
              const d = destinations.find((x) => x.slug === t.destination);
              return (
                <li key={t.id} className="break-inside-avoid rounded-card border border-line bg-white p-6">
                  <Quote className="h-7 w-7 text-brand" aria-hidden />
                  {t.rating && (
                    <p className="mt-3 flex gap-0.5" aria-label={`${t.rating} out of 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < t.rating! ? "fill-brand text-brand" : "text-line"}`} aria-hidden />
                      ))}
                    </p>
                  )}
                  <blockquote className="mt-3 leading-relaxed text-ink whitespace-pre-line">{t.quote}</blockquote>
                  <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                    {t.photo ? (
                      <Image src={t.photo} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft font-display font-bold text-ink" aria-hidden>
                        {t.name.charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold text-ink">{t.name}</p>
                      {(t.course || t.university) && <p>{[t.course, t.university].filter(Boolean).join(", ")}</p>}
                      {d && (
                        <p>
                          {d.flag} {d.name}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <CtaBand title="Start your own story" />
    </>
  );
}
