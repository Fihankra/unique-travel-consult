import Link from "next/link";
import { site } from "@/lib/site";

// Temporary SVG recreation of the chevron mark from the flyer.
// Replace with the client's original logo file when available.
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
      <path d="M2 4 L24 26 L46 4 L38 4 L24 18 L10 4 Z" fill="currentColor" />
      <path d="M24 2 L28 7 L24 12 L20 7 Z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand text-ink">
        <LogoMark className="h-6 w-7" />
      </span>
      <span className={`font-display text-[15px] font-extrabold uppercase leading-[1.05] tracking-tight ${inverted ? "text-white" : "text-ink"}`}>
        Unique Travel
        <br />
        <span className="text-[12px] tracking-[0.18em]">Consult</span>
      </span>
    </Link>
  );
}
