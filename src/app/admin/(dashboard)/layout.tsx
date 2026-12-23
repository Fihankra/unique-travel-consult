import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, ExternalLink, Inbox, LogOut, UserCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { signOut } from "../login/actions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

const nav = [
  { href: "/admin/leads", label: "Leads", icon: UserCheck },
  { href: "/admin/messages", label: "Messages", icon: Inbox },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3 lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:items-stretch lg:justify-start lg:border-r lg:border-b-0 lg:py-6">
        <Logo className="h-10 w-auto lg:h-12" />
        <nav className="flex gap-1 lg:mt-8 lg:flex-col" aria-label="Admin">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-brand-soft">
              <n.icon className="h-4 w-4 text-brand-dark" /> <span className="max-sm:sr-only">{n.label}</span>
            </Link>
          ))}
        </nav>
        <div className="flex gap-1 lg:mt-auto lg:flex-col">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface">
            <ExternalLink className="h-4 w-4" /> <span className="max-sm:sr-only">View site</span>
          </Link>
          <form action={signOut}>
            <button type="submit" className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface">
              <LogOut className="h-4 w-4" /> <span className="max-sm:sr-only">Log out</span>
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 lg:px-10">{children}</main>
    </div>
  );
}
