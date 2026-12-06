import Link from "next/link";
import { Mail } from "lucide-react";
import { Logo } from "./logo";
import { WhatsAppIcon } from "./whatsapp-icon";
import { destinations } from "@/lib/destinations";
import { site, whatsappLink } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo inverted className="h-14 w-auto" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{site.description}</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Destinations</h4>
          <ul className="mt-4 space-y-2 text-sm">
            {destinations.map((d) => (
              <li key={d.slug}>
                <Link href={`/destinations/${d.slug}`} className="hover:text-brand">
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Contact</h4>
          <ul className="mt-4 space-y-3 text-sm">
            {site.whatsapp.map((w) => (
              <li key={w.number}>
                <a href={whatsappLink(w.number)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brand">
                  <WhatsAppIcon className="h-4 w-4" /> {w.display}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${site.email}`} className="flex items-center gap-2 break-all hover:text-brand">
                <Mail className="h-4 w-4 shrink-0" /> {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">
        © {site.name}. All rights reserved.
      </div>
    </footer>
  );
}
