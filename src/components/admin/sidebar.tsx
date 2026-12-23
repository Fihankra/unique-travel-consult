"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import {
  BarChart3,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  Users,
  PanelsTopLeft,
} from "lucide-react";

const icons = {
  dashboard: LayoutDashboard,
  leads: UserCheck,
  messages: Inbox,
  students: GraduationCap,
  analytics: BarChart3,
  documents: FileCheck2,
  content: PanelsTopLeft,
  team: Users,
  roles: KeyRound,
};
export type NavIcon = keyof typeof icons;
export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  badge?: number;
};
type Person = { name: string; roleName: string; isAdmin: boolean };

const STORAGE_KEY = "admin-sidebar";

// Runs before first paint (see the admin layout) so a collapsed sidebar doesn't flash open.
export const sidebarScript = `try{if(localStorage.getItem("${STORAGE_KEY}")==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch(e){}`;

// The saved choice lives in localStorage; components re-read it when toggled.
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const readCollapsed = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "collapsed";
  } catch {
    return false;
  }
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

export function Sidebar({
  items,
  person,
  signOut,
}: {
  items: NavItem[];
  person: Person | null;
  signOut: () => Promise<void>;
}) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);

  // Mirror the choice on <html> so the layout grid and labels follow it.
  useEffect(() => {
    document.documentElement.dataset.sidebar = collapsed
      ? "collapsed"
      : "expanded";
  }, [collapsed]);
  useEffect(
    () => () => void delete document.documentElement.dataset.sidebar,
    [],
  );

  const toggle = () => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "expanded" : "collapsed");
    } catch {}
    listeners.forEach((l) => l());
  };

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(`${href}/`);
  const label = "lg:collapsed:sr-only";
  const link = (active: boolean) =>
    `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition lg:collapsed:justify-center lg:collapsed:px-0 ${
      active ? "bg-ink text-white" : "text-ink hover:bg-surface"
    }`;

  return (
    <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-white lg:h-screen lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between gap-2 px-4 py-3 lg:px-4 lg:pt-5 lg:pb-4 lg:collapsed:flex-col lg:collapsed:px-2">
        <Link href="/admin" className="shrink-0" aria-label="Dashboard home">
          <Image
            src="/brand/logo.png"
            alt="Unique Travel Consult"
            width={720}
            height={271}
            className="h-10 w-auto lg:h-11 lg:collapsed:hidden"
          />
          <Image
            src="/brand/mark.png"
            alt=""
            width={512}
            height={248}
            className="hidden h-6 w-auto lg:collapsed:block"
          />
        </Link>
        <div className="flex items-center gap-1 lg:hidden">
          <Link
            href="/admin/account"
            className="grid h-9 w-9 place-items-center rounded-full bg-ink text-xs font-bold text-white"
            aria-label="My account"
          >
            {initials(person?.name ?? "")}
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg p-2 text-body hover:bg-surface hover:text-ink"
              aria-label="Log out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </form>
        </div>
        <button
          type="button"
          onClick={toggle}
          className="hidden rounded-lg p-2 text-body hover:bg-surface hover:text-ink lg:inline-flex"
          aria-label={
            collapsed ? "Expand sidebar" : "Collapse sidebar to icons"
          }
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-5 w-5" />
          ) : (
            <PanelLeftClose className="h-5 w-5" />
          )}
        </button>
      </div>

      <nav
        className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0 lg:collapsed:px-2"
        aria-label="Admin"
      >
        {items.map((n) => {
          const Icon = icons[n.icon];
          const active = isActive(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              title={collapsed ? n.label : undefined}
              className={link(active)}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${active ? "text-brand" : "text-brand-dark"}`}
              />
              <span className={label}>{n.label}</span>
              {!!n.badge && (
                <span
                  className={`ml-auto rounded-full px-1.5 text-xs font-bold tabular-nums lg:collapsed:absolute lg:collapsed:top-0.5 lg:collapsed:right-0.5 lg:collapsed:ml-0 lg:collapsed:min-w-4 lg:collapsed:px-1 lg:collapsed:text-[10px] ${
                    active ? "bg-brand text-ink" : "bg-brand-soft text-ink"
                  }`}
                  aria-label={`${n.badge} new`}
                >
                  {n.badge > 99 ? "99+" : n.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="hidden gap-1 border-t border-line p-3 lg:grid lg:collapsed:px-2">
        {person && (
          <Link
            href="/admin/account"
            aria-current={isActive("/admin/account") ? "page" : undefined}
            title={collapsed ? `${person.name} · My account` : undefined}
            className={`flex items-center gap-3 rounded-lg p-2 transition lg:collapsed:justify-center ${isActive("/admin/account") ? "bg-surface" : "hover:bg-surface"}`}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">
              {initials(person.name)}
            </span>
            <span className="min-w-0 lg:collapsed:sr-only">
              <span className="block truncate text-sm font-semibold text-ink">
                {person.name}
              </span>
              <span className="block truncate text-xs">
                {person.roleName} · My account
              </span>
            </span>
          </Link>
        )}
        <Link
          href="/"
          title={collapsed ? "View site" : undefined}
          className={link(false).replace("font-semibold", "font-medium")}
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" />{" "}
          <span className={label}>View site</span>
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            title={collapsed ? "Log out" : undefined}
            className={`${link(false).replace("font-semibold", "font-medium")} w-full`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />{" "}
            <span className={label}>Log out</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
