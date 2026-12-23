import { headers } from "next/headers";

// The site's own address for links in emails. Uses NEXT_PUBLIC_SITE_URL when set (production),
// otherwise the address this request came in on (local development, previews).
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

// A one-time link that signs the student in, then takes them to choose a password.
export async function signInLink(tokenHash: string, type: string, next = "/portal/welcome") {
  const p = new URLSearchParams({ token_hash: tokenHash, type, next });
  return `${await siteOrigin()}/auth/confirm?${p}`;
}
