"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { destinations } from "@/lib/destinations";
import { mainNav } from "@/lib/nav";
import { site, whatsappLink } from "@/lib/site";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // While open: stop the page behind from scrolling, and close on Escape.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition hover:border-ink/40"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* The header uses backdrop-blur, which traps `fixed` children, so the panel is absolutely positioned below it. */}
      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-white"
      >
        <nav className="flex min-h-full flex-col px-5 pb-28 pt-4" aria-label="Main">
          <ul className="divide-y divide-line">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={close} className="flex items-center justify-between py-4 font-display text-xl font-bold text-ink">
                  {item.label} <ArrowRight className="h-5 w-5 text-brand-dark" />
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-sm font-semibold text-ink">Where would you like to study?</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {destinations.map((d) => (
              <Link
                key={d.slug}
                href={`/destinations/${d.slug}`}
                onClick={close}
                className="flex items-center gap-2.5 rounded-xl border border-line px-3.5 py-3 text-sm font-semibold text-ink transition hover:border-brand hover:bg-brand-soft"
              >
                <span className="text-xl">{d.flag}</span> {d.name}
              </Link>
            ))}
          </div>

          <Link
            href="/eligibility"
            onClick={close}
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink transition hover:bg-brand-dark"
          >
            Check your eligibility <ArrowRight className="h-4 w-4" />
          </Link>

          <div className="mt-8 grid gap-2 text-sm">
            {site.whatsapp.map((w) => (
              <a key={w.number} href={whatsappLink(w.number)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-ink">
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> {w.display} <span className="text-body">({w.label})</span>
              </a>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
