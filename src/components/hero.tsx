"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { destinations } from "@/lib/destinations";
import { site, whatsappLink } from "@/lib/site";

const SLIDE_MS = 7000;

export function Hero() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const id = setTimeout(() => setActive((i) => (i + 1) % destinations.length), SLIDE_MS);
    return () => clearTimeout(id);
  }, [active, paused, reducedMotion]);

  // On narrow screens the tabs scroll sideways; keep the active one in view.
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.children[active] as HTMLElement | undefined;
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: reducedMotion ? "auto" : "smooth" });
  }, [active, reducedMotion]);

  const current = destinations[active];
  const autoplay = !paused && !reducedMotion;

  return (
    <section
      className="relative isolate flex min-h-[640px] flex-col overflow-hidden bg-ink md:h-[calc(100svh-4.5rem)] md:max-h-[880px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Study destinations"
    >
      {/* Photos */}
      {destinations.map((d, i) => (
        <Image
          key={d.slug}
          src={d.photo.src}
          alt={i === active ? d.photo.alt : ""}
          aria-hidden={i !== active}
          fill
          sizes="100vw"
          placeholder="blur"
          preload={i === 0}
          className={`-z-20 object-cover transition-[opacity,transform] duration-[1400ms] ease-out ${
            i === active ? "scale-100 opacity-100" : "scale-105 opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/90 via-ink/60 to-ink/10" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-ink/90 to-transparent" aria-hidden />

      {/* Copy */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-20">
        <div className="max-w-2xl">
          <h1 className="text-balance text-4xl font-extrabold leading-[1.05] text-white sm:text-6xl">
            Study in the USA, UK, Canada, Australia &amp; Europe.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/80">
            We guide you from choosing a university to landing with your student visa. One simple online application,
            and a team that follows up for you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/eligibility"
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-ink transition hover:bg-brand-dark"
            >
              Check your eligibility <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={whatsappLink(site.whatsapp[0].number)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> Free consultation
            </a>
          </div>
          <Link
            href={`/destinations/${current.slug}`}
            className="group mt-10 inline-flex items-center gap-2 text-sm font-medium text-white/85 hover:text-white"
            aria-live="polite"
          >
            <MapPin className="h-4 w-4 text-brand" />
            {current.city}, {current.name}
            <span className="inline-flex items-center gap-1 text-brand">
              · Explore <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
      </div>

      {/* Destination tabs */}
      <div className="mx-auto w-full max-w-6xl px-5 pb-8">
        <div ref={tabsRef} className="flex snap-x gap-px overflow-x-auto rounded-card border border-white/15 bg-white/15 [scrollbar-width:none] lg:grid lg:grid-cols-7 lg:overflow-hidden">
          {destinations.map((d, i) => (
            <button
              key={d.slug}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              aria-label={`Show ${d.name}`}
              className={`relative flex min-w-[150px] flex-1 snap-start items-center gap-3 px-4 py-4 text-left transition lg:min-w-0 ${
                i === active ? "bg-ink/70" : "bg-ink/40 hover:bg-ink/60"
              } backdrop-blur`}
            >
              <span className="absolute inset-x-0 top-0 h-0.5 bg-white/10" aria-hidden>
                {i === active && (
                  <span
                    key={`${active}-${autoplay}`}
                    className={`block h-full bg-brand ${autoplay ? "animate-[hero-progress_linear_forwards]" : "w-full"}`}
                    style={autoplay ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                  />
                )}
              </span>
              <span className="text-2xl">{d.flag}</span>
              <span>
                <span className={`block text-sm font-semibold ${i === active ? "text-white" : "text-white/75"}`}>{d.shortName}</span>
                <span className="block text-xs text-white/55">{d.city}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
