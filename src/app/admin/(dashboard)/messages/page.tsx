import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { Empty, inputClass, StatusBadge, Tabs } from "@/components/admin/ui";
import { cleanSearch, PAGE_SIZE, pageNumber, statusCounts } from "@/lib/admin-data";
import { requirePermission } from "@/lib/auth";
import { flagFor, inquiryStatuses, label, options, timeAgo } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Messages" };

type Params = PageProps<"/admin/messages">["searchParams"];

export default function MessagesPage(props: PageProps<"/admin/messages">) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Messages</h1>
        <p className="mt-1 text-sm">From the contact form, newest first.</p>
      </div>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading messages…</p>}>
        <MessagesList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function MessagesList({ searchParams }: { searchParams: Params }) {
  const staff = await requirePermission("messages.view", "/admin/messages");
  const sp = await searchParams;
  const status = inquiryStatuses.some((s) => s.value === sp.status) ? String(sp.status) : "all";
  const subject = options.contactSubjects.some((o) => o.value === sp.subject) ? String(sp.subject) : "";
  const mine = sp.mine === "1";
  const q = cleanSearch(sp.q);
  const page = pageNumber(sp.page);

  const supabase = await createClient();
  let query = supabase
    .from("inquiries")
    .select("id, name, email, subject, destination, study_level, message, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status !== "all") query = query.eq("status", status);
  if (subject) query = query.eq("subject", subject);
  if (mine) query = query.eq("assigned_to", staff.id);
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%,message.ilike.%${q}%`);

  const [{ data: rows, count, error }, counts] = await Promise.all([query, statusCounts("inquiries", inquiryStatuses.map((s) => s.value))]);
  if (error) console.error("Messages list failed", error);

  const link = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status: status === "all" ? undefined : status, subject: subject || undefined, mine: mine ? "1" : undefined, q: q || undefined, ...over };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/admin/messages${s ? `?${s}` : ""}`;
  };
  const total = count ?? 0;

  return (
    <>
      <Tabs
        current={status}
        items={[{ value: "all", label: "All", count: counts.all, href: link({ status: undefined, page: undefined }) }].concat(
          inquiryStatuses.map((s) => ({ value: s.value, label: s.label, count: counts[s.value], href: link({ status: s.value, page: undefined }) })),
        )}
      />

      <form className="flex flex-wrap items-center gap-2" role="search">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <label className="relative">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body" />
          <input name="q" defaultValue={q} placeholder="Name, email, phone or text" className={`${inputClass} w-64 pl-9`} />
        </label>
        <select name="subject" defaultValue={subject} className={inputClass} aria-label="Subject">
          <option value="">All subjects</option>
          {options.contactSubjects.map((o) => (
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
        {(q || subject || mine) && (
          <Link href={link({ q: undefined, subject: undefined, mine: undefined, page: undefined })} className="px-2 text-sm font-semibold text-ink underline underline-offset-4">
            Clear
          </Link>
        )}
      </form>

      {!rows || rows.length === 0 ? (
        <Empty>{counts.all === 0 ? "No messages yet. Messages from the contact form will appear here." : "No messages match these filters."}</Empty>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white">
          {rows.map((r) => {
            const st = inquiryStatuses.find((s) => s.value === r.status) ?? inquiryStatuses[0];
            return (
              <li key={r.id} className="relative flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-3.5 hover:bg-surface sm:flex-nowrap">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${r.status === "new" ? "bg-brand" : "bg-transparent"}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <Link href={`/admin/messages/${r.id}`} className={`text-ink after:absolute after:inset-0 ${r.status === "new" ? "font-bold" : "font-semibold"}`}>
                      {r.name}
                    </Link>
                    <span className="text-xs">{r.email}</span>
                  </div>
                  <p className="text-sm">
                    <span className="font-medium text-ink">{label(options.contactSubjects, r.subject)}</span>
                    {r.destination && <span> · {flagFor(r.destination)} {label(options.destinationOptions, r.destination)}</span>}
                    {r.study_level && <span> · {label(options.studyLevels, r.study_level)}</span>}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-sm">{r.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 pl-6 sm:flex-col sm:items-end sm:gap-1.5 sm:pl-0">
                  <span className="text-xs whitespace-nowrap">{timeAgo(r.created_at)}</span>
                  <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                </div>
              </li>
            );
          })}
        </ul>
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
