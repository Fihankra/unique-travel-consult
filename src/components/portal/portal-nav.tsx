"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PortalNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  const items = [
    { href: "/portal", label: "Overview" },
    { href: "/portal/documents", label: "Documents" },
    { href: "/portal/messages", label: "Messages", badge: unread },
    { href: "/portal/account", label: "My account" },
  ];
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Portal">
      {items.map((i) => {
        const active = i.href === "/portal" ? pathname === "/portal" : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold whitespace-nowrap transition ${active ? "border-brand text-ink" : "border-transparent text-body hover:text-ink"}`}
          >
            {i.label}
            {!!i.badge && <span className="rounded-full bg-brand px-1.5 text-xs font-bold text-ink tabular-nums">{i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
