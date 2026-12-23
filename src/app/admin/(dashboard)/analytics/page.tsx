import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, Bot, Bug, Copy, FileSearch, KeyRound, MailWarning, ShieldAlert, ShieldCheck } from "lucide-react";
import { PagedTable } from "@/components/admin/paged-table";
import { DailyChart, type DailyPoint } from "@/components/admin/daily-chart";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Analytics" };

type Row = { label: string; views: number; visitors: number };
type SecurityEvent = {
  created_at: string;
  kind: string;
  blocked: boolean;
  ip: string | null;
  country: string | null;
  method: string | null;
  path: string | null;
  user_agent: string | null;
  detail: string | null;
};
type IpRow = {
  ip: string;
  requests: number;
  suspicious: number;
  peak_hour: number;
  last_seen: string;
  country: string | null;
  browser: string | null;
  user_agent: string | null;
};
type Totals = { views: number; visitors: number; eligibility: number; messages: number };
type Report = {
  days: number;
  totals: Totals;
  previous: Totals;
  live: number;
  daily: DailyPoint[];
  pages: Row[];
  referrers: Row[];
  campaigns: Row[];
  countries: Row[];
  devices: Row[];
  browsers: Row[];
  os: Row[];
  security: null | { total: number; blocked: number; by_kind: { label: string; events: number; ips: number }[]; recent: SecurityEvent[]; ips: IpRow[] };
};

const ranges = [
  { value: "1", label: "Today" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

// More requests than this from one IP in a single hour is flagged.
// Busy, shared mobile networks are normal for our visitors; only flag clearly abnormal traffic.
const HIGH_RATE_PER_HOUR = 100;

const kinds: Record<string, { label: string; icon: typeof Bug }> = {
  scanner_probe: { label: "Scanner probe", icon: FileSearch },
  injection_attempt: { label: "Injection attempt", icon: Bug },
  bad_bot: { label: "Attack tool", icon: Bot },
  failed_login: { label: "Failed staff login", icon: KeyRound },
  spam_blocked: { label: "Form spam blocked", icon: MailWarning },
  duplicate_blocked: { label: "Repeat eligibility check", icon: Copy },
};

export default function AnalyticsPage(props: PageProps<"/admin/analytics">) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading analytics…</p>}>
      <AnalyticsReport searchParams={props.searchParams} />
    </Suspense>
  );
}

async function AnalyticsReport({ searchParams }: { searchParams: PageProps<"/admin/analytics">["searchParams"] }) {
  await requirePermission("analytics.view", "/admin/analytics");
  const { range } = await searchParams;
  const days = ranges.some((r) => r.value === range) ? Number(range) : 30;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("analytics_report", { p_days: days });
  if (error || !data) {
    console.error("Analytics report failed", error);
    return <p className="rounded-card border border-line bg-white p-8 text-center">Analytics could not be loaded. Please try again shortly.</p>;
  }
  const r = data as Report;
  const conversion = r.totals.visitors ? ((r.totals.eligibility + r.totals.messages) / r.totals.visitors) * 100 : 0;

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Analytics</h1>
          <p className="mt-1 text-sm">
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-green-600 align-middle" aria-hidden />
            {r.live} {r.live === 1 ? "visitor" : "visitors"} in the last 5 minutes · Days are in UTC
          </p>
        </div>
        <nav className="flex rounded-full border border-line bg-white p-1 text-sm font-semibold" aria-label="Date range">
          {ranges.map((x) => (
            <Link
              key={x.value}
              href={`/admin/analytics?range=${x.value}`}
              aria-current={Number(x.value) === days ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 ${Number(x.value) === days ? "bg-ink text-white" : "text-ink hover:bg-surface"}`}
            >
              {x.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Visitors" value={r.totals.visitors} previous={r.previous.visitors} hint="Unique per day" />
        <Stat label="Page views" value={r.totals.views} previous={r.previous.views} />
        <Stat label="Eligibility checks" value={r.totals.eligibility} previous={r.previous.eligibility} />
        <Stat label="Messages" value={r.totals.messages} previous={r.previous.messages} />
        <div className="rounded-card border border-line bg-white p-5">
          <p className="text-sm">Visitors who got in touch</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-ink">{conversion.toFixed(1)}%</p>
          <p className="mt-1 text-xs">Eligibility checks and messages ÷ visitors</p>
        </div>
      </div>

      <Card title="Visitors per day">
        {r.totals.views === 0 ? (
          <Empty>No visits recorded in this period yet.</Empty>
        ) : (
          <>
            <DailyChart data={r.daily} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-ink">Show as a table</summary>
              <table className="mt-3 w-full text-left">
                <thead className="text-xs text-body">
                  <tr>
                    <th className="py-1.5 font-semibold">Day</th>
                    <th className="py-1.5 text-right font-semibold">Visitors</th>
                    <th className="py-1.5 text-right font-semibold">Page views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {r.daily.map((d) => (
                    <tr key={d.day}>
                      <td className="py-1.5">{new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</td>
                      <td className="py-1.5 text-right tabular-nums text-ink">{d.visitors}</td>
                      <td className="py-1.5 text-right tabular-nums text-ink">{d.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Top pages">
          <BarList rows={r.pages} metric="views" mono />
        </Card>
        <Card title="Where visitors came from">
          <BarList rows={r.referrers} metric="visitors" />
        </Card>
        <Card title="Countries">
          <BarList rows={r.countries.map((c) => ({ ...c, label: countryName(c.label) }))} metric="visitors" />
        </Card>
        <Card title="Campaigns (UTM links)">
          <BarList rows={r.campaigns} metric="visitors" empty="No visits from tagged links yet. Add ?utm_source=… to links you share." />
        </Card>
        <Card title="Devices">
          <BarList rows={r.devices.map((d) => ({ ...d, label: d.label.charAt(0).toUpperCase() + d.label.slice(1) }))} metric="visitors" />
        </Card>
        <Card title="Browsers and systems">
          <div className="grid gap-6 sm:grid-cols-2">
            <BarList rows={r.browsers} metric="visitors" />
            <BarList rows={r.os} metric="visitors" />
          </div>
        </Card>
      </div>

      {r.security && <Security s={r.security} />}
    </div>
  );
}

function Security({ s }: { s: NonNullable<Report["security"]> }) {
  const flagged = s.ips.filter((ip) => ip.suspicious > 0 || ip.peak_hour > HIGH_RATE_PER_HOUR);
  return (
    <section id="security" className="grid scroll-mt-6 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-8">
        <h2 className="text-2xl font-extrabold">Security</h2>
        <p className="flex items-center gap-2 text-sm">
          {s.total === 0 ? (
            <>
              <ShieldCheck className="h-4 w-4 text-green-700" /> No suspicious activity in this period.
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4 text-red-700" /> {s.total} suspicious {s.total === 1 ? "request" : "requests"}, {s.blocked} blocked · {flagged.length} flagged{" "}
              {flagged.length === 1 ? "IP" : "IPs"}
            </>
          )}
        </p>
      </div>

      {s.by_kind.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {s.by_kind.map((k) => {
            const meta = kinds[k.label] ?? { label: k.label, icon: AlertTriangle };
            return (
              <div key={k.label} className="rounded-card border border-line bg-white p-5">
                <p className="flex items-center gap-2 text-sm">
                  <meta.icon className="h-4 w-4 text-red-700" /> {meta.label}
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold text-ink">{k.events}</p>
                <p className="mt-1 text-xs">
                  from {k.ips} {k.ips === 1 ? "IP" : "IPs"}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <Card title="IP addresses" note={`Busiest and most suspicious first. Flagged when an IP triggers a security rule or makes more than ${HIGH_RATE_PER_HOUR} requests in an hour. IPs are deleted after 30 days.`}>
        {s.ips.length === 0 ? (
          <Empty>No visits recorded in this period yet.</Empty>
        ) : (
          <PagedTable
            noun="IP addresses"
            className="min-w-[46rem]"
            head={
              <thead className="text-xs text-body">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-semibold">IP address</th>
                  <th className="py-2 pr-3 font-semibold">Country</th>
                  <th className="py-2 pr-3 text-right font-semibold">Requests</th>
                  <th className="py-2 pr-3 text-right font-semibold">Busiest hour</th>
                  <th className="py-2 pr-3 font-semibold">Browser</th>
                  <th className="py-2 pr-3 font-semibold">Last seen</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
            }
            rows={s.ips.map((ip) => {
                  const suspicious = ip.suspicious > 0;
                  const busy = ip.peak_hour > HIGH_RATE_PER_HOUR;
                  return (
                    <tr key={ip.ip}>
                      <td className="py-2 pr-3 font-mono text-xs text-ink">{ip.ip}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{countryName(ip.country ?? "??")}</td>
                      <td className="py-2 pr-3 text-right tabular-nums text-ink">{ip.requests}</td>
                      <td className="py-2 pr-3 text-right tabular-nums text-ink">{ip.peak_hour}</td>
                      <td className="max-w-[14rem] truncate py-2 pr-3" title={ip.user_agent ?? undefined}>
                        {ip.browser ?? shortAgent(ip.user_agent)}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">{fmtTime(ip.last_seen)}</td>
                      <td className="py-2">
                        {suspicious ? (
                          <Badge tone="critical">{ip.suspicious} suspicious</Badge>
                        ) : busy ? (
                          <Badge tone="warning">High traffic</Badge>
                        ) : (
                          <Badge tone="good">Normal</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
          />
        )}
      </Card>

      <Card title="Recent suspicious requests" note="Latest 50 in this period, 10 per page. Security records are deleted after 90 days.">
        {s.recent.length === 0 ? (
          <Empty>Nothing suspicious. Blocked scanners, injection attempts, attack tools, failed staff logins and form spam will show here.</Empty>
        ) : (
          <PagedTable
            noun="requests"
            className="min-w-[52rem]"
            head={
              <thead className="text-xs text-body">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-semibold">Time</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 pr-3 font-semibold">IP address</th>
                  <th className="py-2 pr-3 font-semibold">Request</th>
                  <th className="py-2 pr-3 font-semibold">Details</th>
                  <th className="py-2 font-semibold">Result</th>
                </tr>
              </thead>
            }
            rows={s.recent.map((e, i) => {
                  const meta = kinds[e.kind] ?? { label: e.kind, icon: AlertTriangle };
                  return (
                    <tr key={i}>
                      <td className="py-2 pr-3 whitespace-nowrap">{fmtTime(e.created_at)}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-ink">
                        <span className="inline-flex items-center gap-1.5">
                          <meta.icon className="h-4 w-4 text-red-700" /> {meta.label}
                        </span>
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        <span className="font-mono text-xs text-ink">{e.ip ?? "—"}</span>
                        {e.country && <span className="ml-1.5 text-xs">{flag(e.country)}</span>}
                      </td>
                      <td className="max-w-[16rem] truncate py-2 pr-3 font-mono text-xs" title={e.path ?? undefined}>
                        {e.method} {e.path}
                      </td>
                      <td className="max-w-[18rem] truncate py-2 pr-3" title={[e.detail, e.user_agent].filter(Boolean).join("\n")}>
                        {e.detail}
                      </td>
                      <td className="py-2">{e.blocked ? <Badge tone="good">Blocked</Badge> : <Badge tone="warning">Logged</Badge>}</td>
                    </tr>
                  );
                })}
          />
        )}
      </Card>
    </section>
  );
}

function Stat({ label, value, previous, hint }: { label: string; value: number; previous: number; hint?: string }) {
  const change = previous > 0 ? ((value - previous) / previous) * 100 : null;
  return (
    <div className="rounded-card border border-line bg-white p-5">
      <p className="text-sm">{label}</p>
      <p className="mt-2 font-display text-3xl font-extrabold text-ink tabular-nums">{value.toLocaleString("en-GB")}</p>
      <p className="mt-1 text-xs">
        {change === null ? (
          <span>{value > 0 ? "No data for the previous period" : "—"}</span>
        ) : (
          <span className={change >= 0 ? "font-semibold text-green-700" : "font-semibold text-red-700"}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% vs previous period
          </span>
        )}
        {hint && <span className="block">{hint}</span>}
      </p>
    </div>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-white p-5">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      {note && <p className="mt-0.5 text-xs">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function BarList({ rows, metric, mono = false, empty = "No data in this period yet." }: { rows: Row[]; metric: "views" | "visitors"; mono?: boolean; empty?: string }) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  const max = Math.max(...rows.map((x) => x[metric]), 1);
  return (
    <div>
      <div className="mb-1.5 flex justify-end text-xs text-body">{metric === "views" ? "Views" : "Visitors"}</div>
      <ul className="grid gap-1.5">
        {rows.map((x) => (
          <li key={x.label} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-sm">
            <span className="absolute inset-y-0 left-0 rounded-md bg-brand-soft" style={{ width: `${(x[metric] / max) * 100}%` }} aria-hidden />
            <span className={`relative min-w-0 truncate text-ink ${mono ? "font-mono text-xs" : ""}`} title={x.label}>
              {x.label}
            </span>
            <span className="relative tabular-nums font-semibold text-ink">{x[metric].toLocaleString("en-GB")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Badge({ tone, children }: { tone: "good" | "warning" | "critical"; children: React.ReactNode }) {
  const styles = { good: "bg-green-50 text-green-800", warning: "bg-amber-50 text-amber-800", critical: "bg-red-50 text-red-800" }[tone];
  const Icon = { good: ShieldCheck, warning: AlertTriangle, critical: ShieldAlert }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${styles}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden /> {children}
    </span>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-surface px-4 py-6 text-center text-sm">{children}</p>;
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function flag(code: string) {
  return /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "";
}

function countryName(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "Unknown";
  try {
    return `${flag(code)} ${regionNames.of(code) ?? code}`;
  } catch {
    return code;
  }
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
}

function shortAgent(ua: string | null) {
  return ua ? ua.split(" ")[0] : "Unknown";
}
