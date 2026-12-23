import Link from "next/link";
import type { Tone } from "@/lib/labels";

const toneClass: Record<Tone, string> = {
  new: "bg-brand-soft text-ink ring-brand/40",
  active: "bg-blue-50 text-blue-800 ring-blue-200",
  good: "bg-green-50 text-green-800 ring-green-200",
  bad: "bg-red-50 text-red-800 ring-red-200",
  muted: "bg-surface text-body ring-line",
};

export function StatusBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ${toneClass[tone]}`}>{children}</span>;
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-bold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  if (children === null || children === undefined || children === "" || (Array.isArray(children) && children.length === 0)) return null;
  return (
    <div className="grid gap-0.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
      <dt className="text-sm">{label}</dt>
      <dd className="text-sm font-medium text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export function Tabs({ items, current }: { items: { href: string; label: string; count?: number; value: string }[]; current: string }) {
  return (
    <nav className="flex flex-wrap gap-1 rounded-full border border-line bg-white p-1 text-sm font-semibold" aria-label="Filter by status">
      {items.map((t) => (
        <Link
          key={t.value}
          href={t.href}
          aria-current={t.value === current ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 ${t.value === current ? "bg-ink text-white" : "text-ink hover:bg-surface"}`}
        >
          {t.label}
          {t.count !== undefined && <span className={`tabular-nums text-xs ${t.value === current ? "text-white/70" : "text-body"}`}>{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-card border border-dashed border-line bg-white px-6 py-14 text-center text-sm">{children}</p>;
}

export const inputClass =
  "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30";
