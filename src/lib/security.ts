import { clientIp, clientLocation } from "@/lib/request-info";
import { serviceInsert } from "@/lib/supabase/service";

export type SecurityKind = "scanner_probe" | "injection_attempt" | "bad_bot" | "failed_login" | "spam_blocked" | "duplicate_blocked";

// Paths this site never serves; requests for them come from vulnerability scanners.
const PROBE =
  /(^|\/)(wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|myadmin|cgi-bin|\.env|\.git|\.svn|\.aws|\.ssh|\.ds_store|\.htaccess|\.htpasswd|server-status|actuator|vendor\/phpunit|boaform|hnap1|owa|autodiscover)(\/|$|\.)|\.(php\d?|asp|aspx|jsp|cgi|sql|bak|old|swp)$/i;

// Common injection payloads in a URL.
const INJECTION =
  /(union(\s|\+|%20)+(all(\s|\+|%20)+)?select|(\s|'|%27)or(\s|\+|%20)+1=1|<script|%3cscript|javascript:|onerror=|\.\.\/|\.\.%2f|%00|\/etc\/passwd|\$\{jndi:|sleep\(\d|benchmark\(|information_schema)/i;

// Attack and scanning tools that identify themselves.
const BAD_BOT = /sqlmap|nikto|nmap|masscan|zgrab|nuclei|acunetix|wpscan|dirbuster|gobuster|ffuf|hydra|netsparker|openvas|w3af|havij|commix/i;

export function inspect(path: string, search: string, ua: string): { kind: SecurityKind; detail: string } | null {
  if (BAD_BOT.test(ua)) return { kind: "bad_bot", detail: "Known attack or scanning tool" };
  if (PROBE.test(path)) return { kind: "scanner_probe", detail: "Request for a file or admin panel this site does not have" };
  let target = path + search;
  try {
    target = decodeURIComponent(target);
  } catch {}
  if (INJECTION.test(target) || INJECTION.test(path + search)) return { kind: "injection_attempt", detail: "Injection pattern in the URL" };
  return null;
}

type HeaderBag = { get(name: string): string | null };

export function logSecurityEvent(
  h: HeaderBag,
  e: { kind: SecurityKind; blocked?: boolean; method?: string; path?: string; detail?: string },
) {
  return serviceInsert("security_events", {
    kind: e.kind,
    blocked: e.blocked ?? false,
    ip: clientIp(h),
    country: clientLocation(h).country,
    method: e.method ?? null,
    path: e.path?.slice(0, 500) ?? null,
    user_agent: h.get("user-agent")?.slice(0, 500) ?? null,
    detail: e.detail?.slice(0, 500) ?? null,
  }).catch((err) => console.error("Security log failed", err));
}
