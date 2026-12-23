import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MessageCircle, Search } from "lucide-react";
import { Pagination, pageSize } from "@/components/admin/pagination";
import { Empty, inputClass, StatusBadge, Tabs } from "@/components/admin/ui";
import { cleanSearch, pageNumber, staffName } from "@/lib/admin-data";
import { requirePermission } from "@/lib/auth";
import { flagFor, label, options, timeAgo } from "@/lib/labels";
import { stageLabel, stages, stageTone } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Students" };

type Params = PageProps<"/admin/students">["searchParams"];
const tabs = [...stages.map((s) => ({ value: s.value, label: s.staff })), { value: "withdrawn", label: "Withdrawn" }];

export default function StudentsPage(props: PageProps<"/admin/students">) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Students</h1>
        <p className="mt-1 text-sm">Approved students with a portal. Approve a lead from its page to add them here.</p>
      </div>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading students…</p>}>
        <StudentList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

type Row = {
  id: string;
  first_name: string | null;
  surname: string | null;
  email: string | null;
  destination: string | null;
  study_level: string | null;
  status: string;
  approved_at: string | null;
  staff_last_read_at: string | null;
  consultant: { first_name: string | null; surname: string | null; email: string | null } | null;
  document_requests: { status: string; required: boolean }[];
  application_messages: { created_at: string; from_staff: boolean }[];
};

async function StudentList({ searchParams }: { searchParams: Params }) {
  const staff = await requirePermission("students.view", "/admin/students");
  const sp = await searchParams;
  const status = tabs.some((t) => t.value === sp.status) ? String(sp.status) : "all";
  const mine = sp.mine === "1";
  const q = cleanSearch(sp.q);
  const page = pageNumber(sp.page);
  const size = pageSize(sp.size);

  const supabase = await createClient();
  let query = supabase
    .from("applications")
    .select(
      "id, first_name, surname, email, destination, study_level, status, approved_at, staff_last_read_at, consultant:profiles!applications_consultant_id_fkey(first_name, surname, email), document_requests(status, required), application_messages(created_at, from_staff)",
      { count: "exact" },
    )
    .not("approved_at", "is", null)
    .order("approved_at", { ascending: false })
    .order("created_at", { referencedTable: "application_messages", ascending: false })
    .limit(1, { referencedTable: "application_messages" })
    .range((page - 1) * size, page * size - 1);
  if (status !== "all") query = query.eq("status", status);
  if (mine) query = query.eq("consultant_id", staff.id);
  if (q) query = query.or(`first_name.ilike.%${q}%,surname.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);

  const countFor = async (s: string) => {
    let c = supabase.from("applications").select("id", { count: "exact", head: true }).not("approved_at", "is", null);
    if (s !== "all") c = c.eq("status", s);
    const { count } = await c;
    return [s, count ?? 0] as const;
  };
  const [{ data, count, error }, counts] = await Promise.all([query, Promise.all(["all", ...tabs.map((t) => t.value)].map(countFor)).then(Object.fromEntries)]);
  if (error) console.error("Students list failed", error);
  const rows = (data ?? []) as unknown as Row[];
  const total = count ?? 0;

  const link = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status: status === "all" ? undefined : status, mine: mine ? "1" : undefined, q: q || undefined, size: size === 20 ? undefined : String(size), ...over };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/admin/students${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <Tabs
        current={status}
        items={[{ value: "all", label: "All", count: counts.all, href: link({ status: undefined, page: undefined }) }].concat(
          tabs.map((t) => ({ value: t.value, label: t.label, count: counts[t.value], href: link({ status: t.value, page: undefined }) })),
        )}
      />

      <form className="flex flex-wrap items-center gap-2" role="search">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <label className="relative">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body" />
          <input name="q" defaultValue={q} placeholder="Name, email or phone" className={`${inputClass} w-64 pl-9`} />
        </label>
        <label className="flex items-center gap-2 px-2 text-sm font-medium text-ink">
          <input type="checkbox" name="mine" value="1" defaultChecked={mine} className="h-4 w-4 accent-[#012562]" /> My students
        </label>
        <button type="submit" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark">
          Filter
        </button>
        {(q || mine) && (
          <Link href={link({ q: undefined, mine: undefined, page: undefined })} className="px-2 text-sm font-semibold text-ink underline underline-offset-4">
            Clear
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <Empty>{counts.all === 0 ? "No students yet. Open a lead and choose “Approve and invite” to give them a portal." : "No students match these filters."}</Empty>
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[58rem] text-left text-sm">
              <thead className="border-b border-line text-xs text-body">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Plans</th>
                  <th className="px-4 py-3 font-semibold">Consultant</th>
                  <th className="px-4 py-3 font-semibold">Documents</th>
                  <th className="px-4 py-3 font-semibold">Messages</th>
                  <th className="px-4 py-3 font-semibold">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => {
                  const reqs = r.document_requests ?? [];
                  const required = reqs.filter((x) => x.required);
                  const approved = required.filter((x) => x.status === "approved").length;
                  const toReview = reqs.filter((x) => x.status === "submitted").length;
                  const last = r.application_messages?.[0];
                  const unread = last && !last.from_staff && (!r.staff_last_read_at || last.created_at > r.staff_last_read_at);
                  const name = [r.first_name, r.surname].filter(Boolean).join(" ") || r.email || "Student";
                  return (
                    <tr key={r.id} className="relative hover:bg-surface">
                      <td className="px-4 py-3">
                        <Link href={`/admin/students/${r.id}`} className="font-semibold text-ink after:absolute after:inset-0">
                          {name}
                        </Link>
                        <span className="block text-xs">{r.email}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-ink">
                          {r.destination ? `${flagFor(r.destination)} ${label(options.destinationOptions, r.destination)}` : "Open"}
                        </span>
                        <span className="block text-xs">{label(options.studyLevels, r.study_level)}</span>
                      </td>
                      <td className="px-4 py-3">{staffName(r.consultant) ?? <span className="text-xs">Not set</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="block h-1.5 w-16 overflow-hidden rounded-full bg-surface">
                            <span className="block h-full rounded-full bg-ink" style={{ width: `${required.length ? (approved / required.length) * 100 : 0}%` }} />
                          </span>
                          <span className="text-xs tabular-nums text-ink">
                            {approved}/{required.length}
                          </span>
                        </div>
                        {toReview > 0 && <span className="mt-0.5 block text-xs font-semibold text-blue-800">{toReview} to review</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {last ? (
                          <span className={`inline-flex items-center gap-1.5 text-xs ${unread ? "font-semibold text-ink" : ""}`}>
                            {unread ? <span className="h-2 w-2 rounded-full bg-brand" aria-label="Unread" /> : <MessageCircle className="h-3.5 w-3.5" />}
                            {unread ? "New from student" : last.from_staff ? "You replied" : "Read"} · {timeAgo(last.created_at)}
                          </span>
                        ) : (
                          <span className="text-xs">None yet</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={stageTone(r.status)}>{stageLabel(r.status)}</StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} size={size} total={total} noun="students" href={(n, sz) => link({ page: n > 1 ? String(n) : undefined, size: sz === 20 ? undefined : String(sz) })} />
        </div>
      )}
    </>
  );
}
