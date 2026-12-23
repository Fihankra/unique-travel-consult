import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Message Unique Travel Consult about studying abroad in the USA, UK, Canada, Australia, Germany, Ireland or Finland. WhatsApp, email or send us a message.",
};

export default function ContactPage() {
  return (
    <section className="bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h1 className="text-4xl font-extrabold">Contact us</h1>
          <p className="mt-4 text-lg leading-relaxed">
            Ask us anything about studying abroad, your application or payment. The fastest way to reach us is WhatsApp, or call our UK team. You can also check our{" "}
            <Link href="/faq" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
              frequently asked questions
            </Link>{" "}
            first.
          </p>

          <div className="mt-8 grid gap-4">
            {site.whatsapp.map((w) => (
              <a
                key={w.number}
                href={whatsappLink(w.number)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 rounded-card border border-line bg-white p-5 transition hover:border-brand"
              >
                <WhatsAppIcon className="h-7 w-7 shrink-0 text-[#25D366]" />
                <span>
                  <span className="block text-sm">WhatsApp ({w.label})</span>
                  <span className="block font-display text-lg font-bold text-ink">{w.display}</span>
                </span>
              </a>
            ))}
            <div className="flex gap-4 rounded-card border border-line bg-white p-5">
              <Phone className="mt-0.5 h-7 w-7 shrink-0 text-brand-dark" />
              <div>
                <span className="block text-sm">Call us (UK)</span>
                <ul className="mt-1 grid gap-1">
                  {site.phones.map((p) => (
                    <li key={p.number}>
                      <a href={`tel:${p.number}`} className="font-display text-lg font-bold whitespace-nowrap text-ink hover:text-brand-dark">
                        {p.display}
                      </a>
                      {p.name && <span className="ml-1.5 text-sm font-medium text-body">({p.name})</span>}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <a href={`mailto:${site.email}`} className="flex items-center gap-4 rounded-card border border-line bg-white p-5 transition hover:border-brand">
              <Mail className="h-7 w-7 shrink-0 text-brand-dark" />
              <span className="min-w-0">
                <span className="block text-sm">Email</span>
                <span className="block font-display text-[15px] font-bold text-ink [overflow-wrap:anywhere] sm:text-lg">{site.email}</span>
              </span>
            </a>
          </div>
        </div>

        <ContactForm />
      </div>
    </section>
  );
}
