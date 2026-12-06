import Link from "next/link";
import { Logo } from "./logo";

const nav = [
  { href: "/#destinations", label: "Destinations" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/requirements", label: "Requirements" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-ink md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-brand-dark">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/apply"
          className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-black/80"
        >
          Apply now
        </Link>
      </div>
    </header>
  );
}
