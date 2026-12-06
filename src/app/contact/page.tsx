import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="text-4xl font-extrabold">Contact us</h1>
      <p className="mt-4 text-lg">The fastest way to reach us is WhatsApp. Book a free consultation any time.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {site.whatsapp.map((w) => (
          <a key={w.number} href={whatsappLink(w.number)} target="_blank" rel="noopener noreferrer" className="rounded-card border border-line p-6 transition hover:border-brand">
            <WhatsAppIcon className="h-6 w-6 text-[#25D366]" />
            <p className="mt-3 text-sm">WhatsApp ({w.label})</p>
            <p className="font-display text-xl font-bold text-ink">{w.display}</p>
          </a>
        ))}
        <a href={`mailto:${site.email}`} className="rounded-card border border-line p-6 transition hover:border-brand sm:col-span-2">
          <Mail className="h-6 w-6 text-brand-dark" />
          <p className="mt-3 text-sm">Email</p>
          <p className="break-all font-display text-xl font-bold text-ink">{site.email}</p>
        </a>
      </div>
      {/* TODO (Phase 2): contact / consultation form saving to the `inquiries` table */}
    </section>
  );
}
