import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const PAGE_SIZES = [10, 20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;

export const pageSize = (v: unknown) => {
  const n = Number(v);
  return (PAGE_SIZES as readonly number[]).includes(n) ? n : DEFAULT_PAGE_SIZE;
};

// Page numbers to show, with null for a gap: 1 … 4 5 6 … 12
export function pageList(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

const cell = "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-semibold tabular-nums";
export const pagerClasses = {
  bar: "flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm",
  current: `${cell} bg-ink text-white`,
  page: `${cell} text-ink hover:bg-surface`,
  disabled: `${cell} text-body/40`,
  gap: `${cell} text-body`,
};

// Links-based pager for server-rendered tables. href(page, size) builds the URL.
export function Pagination({
  page,
  size,
  total,
  href,
  noun = "rows",
}: {
  page: number;
  size: number;
  total: number;
  href: (page: number, size: number) => string;
  noun?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <div className={pagerClasses.bar}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>
          {from}–{to} of {total.toLocaleString("en-GB")} {noun}
        </span>
        <span className="flex items-center gap-1 text-xs">
          Show
          {PAGE_SIZES.map((s) => (
            <Link key={s} href={href(1, s)} aria-current={s === size ? "true" : undefined} className={s === size ? "rounded px-1.5 py-0.5 font-semibold text-ink ring-1 ring-line" : "rounded px-1.5 py-0.5 hover:text-ink"}>
              {s}
            </Link>
          ))}
        </span>
      </div>
      <nav className="flex items-center gap-1" aria-label="Pages">
        {page > 1 ? (
          <Link href={href(page - 1, size)} className={pagerClasses.page} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </Link>
        ) : (
          <span className={pagerClasses.disabled} aria-hidden>
            <ChevronLeft className="h-4 w-4" />
          </span>
        )}
        {pageList(page, pages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className={pagerClasses.gap}>
              …
            </span>
          ) : (
            <Link key={n} href={href(n, size)} aria-current={n === page ? "page" : undefined} className={n === page ? pagerClasses.current : pagerClasses.page}>
              {n}
            </Link>
          ),
        )}
        {page < pages ? (
          <Link href={href(page + 1, size)} className={pagerClasses.page} aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className={pagerClasses.disabled} aria-hidden>
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </nav>
    </div>
  );
}
