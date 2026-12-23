"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageList, pagerClasses } from "./pagination";

// Pages through rows that are already loaded (e.g. from the analytics report).
export function PagedTable({
  head,
  rows,
  pageSize = 10,
  className = "",
  noun = "rows",
}: {
  head: React.ReactNode;
  rows: React.ReactNode[];
  pageSize?: number;
  className?: string;
  noun?: string;
}) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const from = rows.length === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, rows.length);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className={`w-full text-left text-sm ${className}`}>
          {head}
          <tbody className="divide-y divide-line">{rows.slice(from - 1, to)}</tbody>
        </table>
      </div>
      {rows.length > pageSize && (
        <div className={`${pagerClasses.bar} -mx-5 -mb-5 mt-3`}>
          <span>
            {from}–{to} of {rows.length} {noun}
          </span>
          <nav className="flex items-center gap-1" aria-label="Pages">
            <button type="button" className={current > 1 ? pagerClasses.page : pagerClasses.disabled} disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">
              <ChevronLeft className="h-4 w-4" />
            </button>
            {pageList(current, pages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} className={pagerClasses.gap}>
                  …
                </span>
              ) : (
                <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === current ? "page" : undefined} className={n === current ? pagerClasses.current : pagerClasses.page}>
                  {n}
                </button>
              ),
            )}
            <button type="button" className={current < pages ? pagerClasses.page : pagerClasses.disabled} disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Next page">
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
