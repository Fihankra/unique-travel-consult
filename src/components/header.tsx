import Link from "next/link";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { mainNav } from "@/lib/nav";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-5">
        <Logo className="h-11 w-auto sm:h-14" />
        <nav className="hidden items-center gap-8 text-sm font-medium text-ink md:flex" aria-label="Main">
          {mainNav.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-brand-dark">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/eligibility"
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-dark"
          >
            Apply now
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
