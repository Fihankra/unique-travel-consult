import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { clientIp, clientLocation, parseUserAgent } from "@/lib/request-info";
import { serviceConfigured, serviceInsert, serviceRpc } from "@/lib/supabase/service";

const clip = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

// Records one page view from the PageViewTracker. Always answers 204 so it gives nothing away.
export async function POST(request: NextRequest) {
  const done = new Response(null, { status: 204 });
  if (!serviceConfigured()) return done;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return done;
  }

  const path = clip(body.path, 300);
  if (!path || !path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return done;

  const ua = request.headers.get("user-agent") ?? "";
  const agent = parseUserAgent(ua);
  if (agent.isCrawler) return done;

  const ip = clientIp(request.headers);
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT ?? process.env.SUPABASE_SECRET_KEY ?? "";
  const visitorHash = createHash("sha256").update(`${salt}|${day}|${ip ?? ""}|${ua}`).digest("hex").slice(0, 32);
  const { country, city } = clientLocation(request.headers);

  await serviceInsert("page_views", {
    path,
    referrer_host: clip(body.referrer, 200),
    utm_source: clip(body.utm_source, 100),
    utm_medium: clip(body.utm_medium, 100),
    utm_campaign: clip(body.utm_campaign, 100),
    country,
    city: clip(city, 100),
    device: agent.device,
    browser: agent.browser,
    os: agent.os,
    ip,
    user_agent: ua.slice(0, 500),
    visitor_hash: visitorHash,
  });

  // Now and then, apply the retention rules (IPs after 30 days, security events after 90).
  if (Math.random() < 0.02) await serviceRpc("prune_analytics");
  return done;
}
