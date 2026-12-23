"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const contentSections = [
  { href: "/admin/content/universities", label: "Universities" },
  { href: "/admin/content/programmes", label: "Programmes" },
  { href: "/admin/content/testimonials", label: "Student stories" },
  { href: "/admin/content/blog", label: "Blog" },
  { href: "/admin/content/partners", label: "Partners" },
  { href: "/admin/content/credentials", label: "Credentials" },
];

export function ContentTabs() {
  return <TabsNav pathname={usePathname()} />;
}

// Also rendered, with no tab highlighted, while the address is not known yet.
export function TabsNav({ pathname }: { pathname: string | null }) {
  return (
    <nav
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 text-sm font-semibold"
      aria-label="Website content"
    >
      <div className="flex gap-1 rounded-full border border-line bg-white p-1">
        {contentSections.map((s) => {
          const active =
            !!pathname && (pathname === s.href || pathname.startsWith(`${s.href}/`));
          return (
            <Link
              key={s.href}
              href={s.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 whitespace-nowrap ${active ? "bg-ink text-white" : "text-ink hover:bg-surface"}`}
            >
              {s.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
