import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { Empty, inputClass, StatusBadge, Tabs } from "@/components/admin/ui";
import { cleanSearch, PAGE_SIZE, pageNumber, statusCounts } from "@/lib/admin-data";
import { requirePermission } from "@/lib/auth";
import { flagFor, label, labels, leadStatuses, options, timeAgo } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Leads" };

type Params = PageProps<"/admin/leads">["searchParams"];

export default function LeadsPage(props: PageProps<"/admin/leads">) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Leads</h1>
        <p className="mt-1 text-sm">Free eligibility checks, newest first.</p>
      </div>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading leads…</p>}>
        <LeadsList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function LeadsList({ searchParams }: { searchParams: Params }) {
  const staff = await requirePermission("leads.view", "/admin/leads");
  const sp = await searchParams;
  const status = leadStatuses.some((s) => s.value === sp.status) ? String(sp.status) : "all";
  const destination = options.destinationOptions.some((o) => o.value === sp.destination) ? String(sp.destination) : "";
  const level = options.studyLevels.some((o) => o.value === sp.level) ? String(sp.level) : "";
  const mine = sp.mine === "1";
  const q = cleanSearch(sp.q);
  const page = pageNumber(sp.page);

  const supabase = await createClient();
  let query = supabase
    .from("eligibility_checks")
    .select("id, full_name, email, phone, destinations, study_level, subject_areas, preferred_intake, budget, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status !== "all") query = query.eq("status", status);
  if (destination) query = query.contains("destinations", [destination]);
  if (level) query = query.eq("study_level", level);
  if (mine) query = query.eq("assigned_to", staff.id);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);

  const [{ data: rows, count, error }, counts] = await Promise.all([query, statusCounts("eligibility_checks", leadStatuses.map((s) => s.value))]);
  if (error) console.error("Leads list failed", error);

  const link = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status: status === "all" ? undefined : status, destination: destination || undefined, level: level || undefined, mine: mine ? "1" : undefined, q: q || undefined, ...over };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/admin/leads${s ? `?${s}` : ""}`;
  };
  const total = count ?? 0;

  return (
    <>
      <Tabs
        current={status}
        items={[{ value: "all", label: "All", count: counts.all, href: link({ status: undefined, page: undefined }) }].concat(
          leadStatuses.map((s) => ({ value: s.value, label: s.label, count: counts[s.value], href: link({ status: s.value, page: undefined }) })),
        )}
      />

      <form className="flex flex-wrap items-center gap-2" role="search">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <label className="relative">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body" />
          <input name="q" defaultValue={q} placeholder="Name, email or phone" className={`${inputClass} w-64 pl-9`} />
        </label>
        <select name="destination" defaultValue={destination} className={inputClass} aria-label="Country">
          <option value="">All countries</option>
          {options.destinationOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="level" defaultValue={level} className={inputClass} aria-label="Study level">
          <option value="">All levels</option>
          {options.studyLevels.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 px-2 text-sm font-medium text-ink">
          <input type="checkbox" name="mine" value="1" defaultChecked={mine} className="h-4 w-4 accent-[#012562]" /> Assigned to me
        </label>
        <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark">
          Filter
        </button>
        {(q || destination || level || mine) && (
          <Link href={link({ q: undefined, destination: undefined, level: undefined, mine: undefined, page: undefined })} className="px-2 text-sm font-semibold text-ink underline underline-offset-4">
            Clear
          </Link>
        )}
      </form>

      {!rows || rows.length === 0 ? (
        <Empty>{counts.all === 0 ? "No eligibility checks yet. They will appear here as soon as students submit the form." : "No leads match these filters."}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-white">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-line text-xs text-body">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Countries</th>
                <th className="px-4 py-3 font-semibold">Level and subject</th>
                <th className="px-4 py-3 font-semibold">Intake</th>
                <th className="px-4 py-3 font-semibold">Budget</th>
                <th className="px-4 py-3 font-semibold">Received</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => {
                const st = leadStatuses.find((s) => s.value === r.status) ?? leadStatuses[0];
                return (
                  <tr key={r.id} className={`relative hover:bg-surface ${r.status === "new" ? "font-medium" : ""}`}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/leads/${r.id}`} className="font-semibold text-ink after:absolute after:inset-0">
                        {r.full_name}
                      </Link>
                      <span className="block text-xs">{r.email}</span>
                    </td>
                    <td className="px-4 py-3 text-base" title={labels(options.destinationOptions, r.destinations).join(", ") || "Open to suggestions"}>
                      {r.destinations.length ? r.destinations.map(flagFor).join(" ") : <span className="text-xs">Open</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-ink">{label(options.studyLevels, r.study_level)}</span>
                      <span className="block max-w-[16rem] truncate text-xs">{labels(options.subjectAreas, r.subject_areas).join(", ")}</span>
                    </td>
                    <td className="px-4 py-3">{label(options.intakes, r.preferred_intake)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{label(options.budgets, r.budget)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{timeAgo(r.created_at)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm">
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={link({ page: String(page - 1) })} className="rounded-full border border-line bg-white px-4 py-2 font-semibold text-ink">
                Previous
              </Link>
            )}
            {page * PAGE_SIZE < total && (
              <Link href={link({ page: String(page + 1) })} className="rounded-full border border-line bg-white px-4 py-2 font-semibold text-ink">
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
