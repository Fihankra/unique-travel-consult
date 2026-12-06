import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import { site, whatsappLink } from "@/lib/site";

export function CtaBand({
  title = "Ready to study abroad?",
  text = "Take the free eligibility check, or talk to us on WhatsApp for a free consultation.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section className="px-5 py-20">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[1.75rem] bg-brand px-8 py-12 md:flex-row md:items-center md:px-14">
        <div>
          <h2 className="text-3xl font-extrabold">{title}</h2>
          <p className="mt-2 max-w-xl text-ink/80">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/eligibility" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white transition hover:bg-ink-dark">
            Check your eligibility <ArrowRight className="h-4 w-4" />
          </Link>
          <a href={whatsappLink(site.whatsapp[0].number)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink">
            <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> WhatsApp us
          </a>
        </div>
      </div>
    </section>
  );
}
