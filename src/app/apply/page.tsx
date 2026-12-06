import type { Metadata } from "next";
import Link from "next/link";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Apply" };

// Phase 3: replace with the multi-step application form (Supabase auth + storage).
export default function ApplyPage() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-dark">Coming soon</p>
      <h1 className="mt-3 text-4xl font-extrabold">Online application</h1>
      <p className="mt-4 text-lg">Our online application with document uploads is on the way. Until then, message us on WhatsApp and we will start your application with you.</p>
      <div className="mt-8 flex justify-center gap-3">
        <a href={whatsappLink(site.whatsapp[0].number, "Hello, I would like to start my study abroad application.")} target="_blank" rel="noopener noreferrer" className="rounded-full bg-brand px-6 py-3.5 font-semibold text-ink">Start on WhatsApp</a>
        <Link href="/requirements" className="rounded-full border border-ink/15 px-6 py-3.5 font-semibold text-ink">See requirements</Link>
      </div>
    </section>
  );
}
