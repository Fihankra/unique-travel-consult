import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { Logo } from "./logo";
import { WhatsAppIcon } from "./whatsapp-icon";
import { destinations } from "@/lib/destinations";
import { footerNav, legalNav } from "@/lib/nav";
import { site, whatsappLink } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-5 py-14 lg:grid-cols-[1.25fr_0.9fr_0.9fr_0.95fr_1.5fr]">
        <div className="col-span-2 lg:col-span-1">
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
        {footerNav.map((group) => (
          <div key={group.title}>
            <h4 className="text-sm font-semibold text-white">{group.title}</h4>
            <ul className="mt-4 space-y-2 text-sm">
              {group.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-brand">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="col-span-2 sm:col-span-1">
          <h4 className="text-sm font-semibold text-white">Contact</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            {site.whatsapp.map((w) => (
              <li key={w.number}>
                <a href={whatsappLink(w.number)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brand">
                  <WhatsAppIcon className="h-4 w-4 shrink-0" /> {w.display}
                </a>
              </li>
            ))}
            {site.phones.map((p) => (
              <li key={p.number}>
                <a href={`tel:${p.number}`} className="flex items-center gap-2 hover:text-brand">
                  <Phone className="h-4 w-4 shrink-0" /> {p.display}
                  {p.name && <span className="text-white/50">({p.name})</span>}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${site.email}`} className="flex items-start gap-2 hover:text-brand">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{site.email}</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs">
          <span>
            © {site.name}. All rights reserved. Developed by{" "}
            <a href="https://fihankratech.com/" target="_blank" rel="noopener" className="font-semibold text-white/80 hover:text-brand">
              Fihankra Tech
            </a>
          </span>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
            {legalNav.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-brand">
                {l.label}
              </Link>
            ))}
            {/* Signed-out visitors are sent to the login page; staff go straight to the dashboard. */}
            <Link href="/admin" prefetch={false} className="hover:text-brand">
              Admin
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
