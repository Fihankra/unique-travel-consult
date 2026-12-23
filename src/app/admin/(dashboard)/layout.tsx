import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BarChart3, ExternalLink, Inbox, KeyRound, LogOut, ShieldCheck, UserCheck, UserRound, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { can, getStaff } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";
import { signOut } from "../login/actions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

const nav: { href: string; label: string; icon: typeof Inbox; needs?: Permission; adminOnly?: boolean }[] = [
  { href: "/admin/leads", label: "Leads", icon: UserCheck, needs: "leads.view" },
  { href: "/admin/messages", label: "Messages", icon: Inbox, needs: "messages.view" },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, needs: "analytics.view" },
  { href: "/admin/team", label: "Team", icon: Users, adminOnly: true },
  { href: "/admin/roles", label: "Roles", icon: KeyRound, adminOnly: true },
];

const item = "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-brand-soft";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3 lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:items-stretch lg:justify-start lg:border-r lg:border-b-0 lg:py-6">
        <Logo className="h-10 w-auto shrink-0 lg:h-12" />
        <Suspense fallback={<div className="flex-1" />}>
          <StaffNav />
        </Suspense>
        <div className="flex gap-1 lg:flex-col">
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

async function StaffNav() {
  const staff = await getStaff();
  if (!staff) return <div className="flex-1" />;
  const links = nav.filter((n) => (n.adminOnly ? staff.isAdmin : !n.needs || can(staff, n.needs)));
  return (
    <>
      <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto lg:mt-8 lg:flex-none lg:flex-col" aria-label="Admin">
        {links.map((n) => (
          <Link key={n.href} href={n.href} className={item}>
            <n.icon className="h-4 w-4 shrink-0 text-brand-dark" /> <span className="max-sm:sr-only">{n.label}</span>
          </Link>
        ))}
      </nav>
      <Link href="/admin/account" className="hidden rounded-lg border border-line px-3 py-2.5 hover:bg-surface lg:mt-auto lg:mb-2 lg:block">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          {staff.isAdmin ? <ShieldCheck className="h-4 w-4 shrink-0 text-brand-dark" /> : <UserRound className="h-4 w-4 shrink-0 text-brand-dark" />}
          <span className="truncate">{staff.name}</span>
        </span>
        <span className="mt-0.5 block text-xs">{staff.roleName} · My account</span>
      </Link>
      <Link href="/admin/account" className={`${item} lg:hidden`} aria-label="My account">
        <UserRound className="h-4 w-4 text-brand-dark" />
      </Link>
    </>
  );
}
