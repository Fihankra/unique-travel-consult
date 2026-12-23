import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Eye, GraduationCap, Inbox, ShieldAlert, ShieldCheck, UserCheck, UserRound, Users } from "lucide-react";
import { DailyChart, type DailyPoint } from "@/components/admin/daily-chart";
import { StatusBadge } from "@/components/admin/ui";
import { can, requireStaff, type Staff } from "@/lib/auth";
import { flagFor, inquiryStatuses, label, leadStatuses, options, timeAgo } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

const DAY = 86_400_000;

// Start of the last 7, 14 and 30 days, for this request.
function windows() {
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * DAY).toISOString();
  return { since7: ago(7), since14: ago(14), since30: ago(30) };
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

type Report = {
  live: number;
  daily: DailyPoint[];
  totals: { views: number; visitors: number; eligibility: number; messages: number };
  security: null | { total: number; blocked: number; by_kind: { label: string; events: number }[] };
};

async function Dashboard() {
  const staff = await requireStaff("/admin");
  const supabase = await createClient();
  const { since7, since14, since30 } = windows();

  const count = async (table: "eligibility_checks" | "inquiries", filter: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const { count } = await filter(base(table));
    return count ?? 0;
  };
  function base(table: "eligibility_checks" | "inquiries") {
    return supabase.from(table).select("id", { count: "exact", head: true });
  }

  const canLeads = can(staff, "leads.view");
  const canMessages = can(staff, "messages.view");
  const canAnalytics = can(staff, "analytics.view");
  const canStudents = can(staff, "students.view");

  const [leads, messages, report, teamSize, students] = await Promise.all([
    canLeads
      ? Promise.all([
          count("eligibility_checks", (q) => q.eq("status", "new")),
          count("eligibility_checks", (q) => q.gte("created_at", since7)),
          count("eligibility_checks", (q) => q.gte("created_at", since14).lt("created_at", since7)),
          count("eligibility_checks", (q) => q.eq("assigned_to", staff.id).in("status", ["new", "contacted"])),
          Promise.all(leadStatuses.map((s) => count("eligibility_checks", (q) => q.eq("status", s.value)))),
          supabase.from("eligibility_checks").select("destinations").gte("created_at", since30).limit(2000),
          supabase.from("eligibility_checks").select("id, full_name, destinations, study_level, status, created_at").order("created_at", { ascending: false }).limit(6),
        ]).then(([fresh, week, prevWeek, mine, byStatus, dest, recent]) => ({ fresh, week, prevWeek, mine, byStatus, dest: dest.data ?? [], recent: recent.data ?? [] }))
      : null,
    canMessages
      ? Promise.all([
          count("inquiries", (q) => q.eq("status", "new")),
          count("inquiries", (q) => q.gte("created_at", since7)),
          count("inquiries", (q) => q.gte("created_at", since14).lt("created_at", since7)),
          count("inquiries", (q) => q.eq("assigned_to", staff.id).in("status", ["new", "in_progress"])),
          supabase.from("inquiries").select("id, name, subject, message, status, created_at").order("created_at", { ascending: false }).limit(6),
        ]).then(([fresh, week, prevWeek, mine, recent]) => ({ fresh, week, prevWeek, mine, recent: recent.data ?? [] }))
      : null,
    canAnalytics ? supabase.rpc("analytics_report", { p_days: 30 }).then(({ data }) => (data as Report | null) ?? null) : null,
    staff.isAdmin
      ? supabase.from("profiles").select("id", { count: "exact", head: true }).not("staff_role_id", "is", null).then(({ count }) => count ?? 0)
      : null,
    canStudents
      ? Promise.all([
          supabase.from("document_requests").select("id", { count: "exact", head: true }).eq("status", "submitted"),
          supabase.from("applications").select("id", { count: "exact", head: true }).not("approved_at", "is", null).not("status", "in", "(completed,withdrawn)"),
        ]).then(([r, a]) => ({ toReview: r.count ?? 0, active: a.count ?? 0 }))
      : null,
  ]);

  // Visitors: last 7 days against the 7 before, from the daily series (unique per day).
  const daily = report?.daily ?? [];
  const visitors7 = daily.slice(-7).reduce((a, d) => a + d.visitors, 0);
  const visitorsPrev7 = daily.slice(-14, -7).reduce((a, d) => a + d.visitors, 0);

  const destTally = new Map<string, number>();
  leads?.dest.forEach((r) => (r.destinations as string[]).forEach((d) => destTally.set(d, (destTally.get(d) ?? 0) + 1)));
  const topDest = [...destTally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);

  const nothing = !canLeads && !canMessages && !canAnalytics && !canStudents && !staff.isAdmin;

  return (
    <div className="grid gap-6">
      <Greeting staff={staff} live={report?.live} />

      {nothing && (
        <p className="rounded-card border border-line bg-white p-8 text-center">
          Your role doesn&apos;t include any dashboard pages yet. Ask an admin to update it.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {leads && (
          <Kpi href="/admin/leads?status=new" icon={UserCheck} label="New leads" value={leads.fresh} note={leads.fresh ? "Waiting for a first reply" : "All caught up"} highlight={leads.fresh > 0} />
        )}
        {messages && (
          <Kpi href="/admin/messages?status=new" icon={Inbox} label="Unread messages" value={messages.fresh} note={messages.fresh ? "From the contact form" : "All caught up"} highlight={messages.fresh > 0} />
        )}
        {leads && <Kpi href="/admin/leads" icon={UserCheck} label="Leads this week" value={leads.week} previous={leads.prevWeek} />}
        {canAnalytics && <Kpi href="/admin/analytics?range=7" icon={Eye} label="Visitors this week" value={visitors7} previous={visitorsPrev7} />}
        {messages && !canAnalytics && <Kpi href="/admin/messages" icon={Inbox} label="Messages this week" value={messages.week} previous={messages.prevWeek} />}
        {(leads || messages) && (
          <Kpi
            href={leads ? "/admin/leads?mine=1" : "/admin/messages?mine=1"}
            icon={UserRound}
            label="Assigned to you"
            value={(leads?.mine ?? 0) + (messages?.mine ?? 0)}
            note="Open leads and messages"
          />
        )}
        {students && (
          <Kpi
            href="/admin/students"
            icon={GraduationCap}
            label="Documents to review"
            value={students.toReview}
            note={`${students.active} active ${students.active === 1 ? "student" : "students"} in the portal`}
            highlight={students.toReview > 0}
          />
        )}
        {teamSize !== null && <Kpi href="/admin/team" icon={Users} label="Team" value={teamSize} note={teamSize === 1 ? "person with access" : "people with access"} />}
      </div>

      {(canAnalytics || leads) && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          {canAnalytics && (
            <Card title="Visitors, last 30 days" href="/admin/analytics" linkLabel="Analytics">
              {report && report.totals.views > 0 ? (
                <>
                  <DailyChart data={daily} />
                  <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm sm:grid-cols-4">
                    <Mini label="Visitors" value={report.totals.visitors} />
                    <Mini label="Page views" value={report.totals.views} />
                    <Mini label="Eligibility checks" value={report.totals.eligibility} />
                    <Mini label="Messages" value={report.totals.messages} />
                  </dl>
                </>
              ) : (
                <Placeholder>No visits recorded yet. They appear here as people browse the site.</Placeholder>
              )}
            </Card>
          )}
          {leads && (
            <Card title="Lead pipeline" href="/admin/leads" linkLabel="All leads">
              <Bars rows={leadStatuses.map((s, i) => ({ label: s.label, value: leads.byStatus[i], href: `/admin/leads?status=${s.value}` }))} />
              <p className="mt-4 text-xs">Every eligibility check, by where it stands now.</p>
            </Card>
          )}
        </div>
      )}

      {(leads || messages) && (
        <div className="grid gap-6 xl:grid-cols-2">
          {leads && (
            <Card title="Latest leads" href="/admin/leads" linkLabel="View all">
              {leads.recent.length === 0 ? (
                <Placeholder>No eligibility checks yet.</Placeholder>
              ) : (
                <ul className="-mx-5 -mb-5 divide-y divide-line border-t border-line">
                  {leads.recent.map((r) => {
                    const st = leadStatuses.find((s) => s.value === r.status) ?? leadStatuses[0];
                    return (
                      <li key={r.id} className="relative flex items-center gap-3 px-5 py-3 hover:bg-surface">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-base" aria-hidden>
                          {(r.destinations as string[])[0] ? flagFor((r.destinations as string[])[0]) : "🌍"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link href={`/admin/leads/${r.id}`} className="block truncate font-semibold text-ink after:absolute after:inset-0">
                            {r.full_name}
                          </Link>
                          <p className="truncate text-xs">
                            {label(options.studyLevels, r.study_level) || "Level not given"} · {timeAgo(r.created_at)}
                          </p>
                        </div>
                        <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          )}
          {messages && (
            <Card title="Latest messages" href="/admin/messages" linkLabel="View all">
              {messages.recent.length === 0 ? (
                <Placeholder>No messages yet.</Placeholder>
              ) : (
                <ul className="-mx-5 -mb-5 divide-y divide-line border-t border-line">
                  {messages.recent.map((m) => {
                    const st = inquiryStatuses.find((s) => s.value === m.status) ?? inquiryStatuses[0];
                    return (
                      <li key={m.id} className="relative flex items-center gap-3 px-5 py-3 hover:bg-surface">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-xs font-bold text-ink" aria-hidden>
                          {m.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link href={`/admin/messages/${m.id}`} className={`block truncate text-ink after:absolute after:inset-0 ${m.status === "new" ? "font-bold" : "font-semibold"}`}>
                            {m.name}
                          </Link>
                          <p className="truncate text-xs">
                            {label(options.contactSubjects, m.subject)} · {m.message}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                          <span className="text-[11px]">{timeAgo(m.created_at)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          )}
        </div>
      )}

      {(leads || report?.security) && (
        <div className="grid gap-6 xl:grid-cols-2">
          {leads && (
            <Card title="Where students want to study" note="Last 30 days">
              {topDest.length === 0 ? (
                <Placeholder>No eligibility checks in the last 30 days.</Placeholder>
              ) : (
                <Bars rows={topDest.map(([d, n]) => ({ label: `${flagFor(d)}  ${label(options.destinationOptions, d)}`, value: n, href: `/admin/leads?destination=${d}` }))} />
              )}
            </Card>
          )}
          {report?.security && (
            <Card title="Security" note="Last 30 days" href="/admin/analytics#security" linkLabel="Details">
              {report.security.total === 0 ? (
                <p className="flex items-center gap-2.5 text-sm">
                  <ShieldCheck className="h-5 w-5 text-green-700" /> No suspicious activity. The site is quiet.
                </p>
              ) : (
                <>
                  <p className="flex items-center gap-2.5 text-sm">
                    <ShieldAlert className="h-5 w-5 text-red-700" />
                    <span>
                      <span className="font-semibold text-ink">{report.security.total.toLocaleString("en-GB")}</span> suspicious requests,{" "}
                      <span className="font-semibold text-ink">{report.security.blocked.toLocaleString("en-GB")}</span> blocked automatically.
                    </span>
                  </p>
                  <div className="mt-4">
                    <Bars rows={report.security.by_kind.map((k) => ({ label: kindLabel[k.label] ?? k.label, value: k.events }))} />
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

const kindLabel: Record<string, string> = {
  scanner_probe: "Scanner probes",
  injection_attempt: "Injection attempts",
  bad_bot: "Attack tools",
  failed_login: "Failed staff logins",
  spam_blocked: "Form spam",
  duplicate_blocked: "Repeat eligibility checks",
};

function Greeting({ staff, live }: { staff: Staff; live?: number }) {
  const now = new Date();
  const hour = Number(now.toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }));
  const part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold">
          {part}, {staff.firstName || staff.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm">
          {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" })} · {staff.roleName}
        </p>
      </div>
      {live !== undefined && (
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-sm">
          <span className="relative flex h-2 w-2" aria-hidden>
            {live > 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60" />}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${live > 0 ? "bg-green-600" : "bg-body/40"}`} />
          </span>
          <span className="font-semibold text-ink tabular-nums">{live}</span> on the site now
        </p>
      )}
    </div>
  );
}

function Kpi({
  href,
  icon: Icon,
  label,
  value,
  previous,
  note,
  highlight = false,
}: {
  href: string;
  icon: typeof Eye;
  label: string;
  value: number;
  previous?: number;
  note?: string;
  highlight?: boolean;
}) {
  const diff = previous === undefined ? null : value - previous;
  return (
    <Link href={href} className={`group relative rounded-card border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md ${highlight ? "border-brand" : "border-line"}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{label}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-full ${highlight ? "bg-brand text-ink" : "bg-brand-soft text-ink"}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold text-ink tabular-nums">{value.toLocaleString("en-GB")}</p>
      {diff !== null ? (
        <p className="mt-1 flex items-center gap-1 text-xs">
          {diff > 0 ? (
            <ArrowUpRight className="h-3.5 w-3.5 text-green-700" />
          ) : diff < 0 ? (
            <ArrowDownRight className="h-3.5 w-3.5 text-red-700" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
          <span className={diff > 0 ? "font-semibold text-green-800" : diff < 0 ? "font-semibold text-red-700" : ""}>
            {diff === 0 ? "Same as" : `${diff > 0 ? "+" : ""}${diff.toLocaleString("en-GB")} on`}
          </span>
          the week before
        </p>
      ) : (
        note && <p className="mt-1 text-xs">{note}</p>
      )}
    </Link>
  );
}

function Card({ title, note, href, linkLabel, children }: { title: string; note?: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-card border border-line bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-ink">
          {title}
          {note && <span className="ml-2 text-xs font-medium text-body">{note}</span>}
        </h2>
        {href && (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-ink hover:text-brand-dark">
            {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

// One measure, one hue: labels in text colour, a thin navy bar, the number at the end.
function Bars({ rows }: { rows: { label: string; value: number; href?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-2.5">
      {rows.map((r) => {
        const inner = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-ink">{r.label}</span>
              <span className="font-semibold text-ink tabular-nums">{r.value.toLocaleString("en-GB")}</span>
            </span>
            <span className="mt-1 block h-1.5 rounded-full bg-surface">
              <span className="block h-full rounded-full bg-ink" style={{ width: `${r.value ? Math.max(2, (r.value / max) * 100) : 0}%` }} />
            </span>
          </>
        );
        return (
          <li key={r.label}>
            {r.href ? (
              <Link href={r.href} className="block rounded-md hover:opacity-80">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs">{label}</dt>
      <dd className="font-display text-xl font-bold text-ink tabular-nums">{value.toLocaleString("en-GB")}</dd>
    </div>
  );
}

function Placeholder({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm">{children}</p>;
}

function DashboardSkeleton() {
  return (
    <div className="grid animate-pulse gap-6" aria-label="Loading dashboard">
      <div className="h-12 w-72 rounded-lg bg-line/60" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-card bg-line/50" />
        ))}
      </div>
      <div className="h-80 rounded-card bg-line/40" />
    </div>
  );
}
