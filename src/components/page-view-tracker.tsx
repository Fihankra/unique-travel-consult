"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Sends one small request per page view to /api/track. No cookies or local storage.
// Skipped when the browser asks not to be tracked.
export function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.globalPrivacyControl || nav.doNotTrack === "1") return;

    const params = new URLSearchParams(search);
    let referrer: string | null = null;
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.host !== location.host) referrer = ref.host;
    } catch {}

    const body = JSON.stringify({
      path: pathname,
      referrer,
      utm_source: params.get("utm_source"),
      utm_medium: params.get("utm_medium"),
      utm_campaign: params.get("utm_campaign"),
    });
    fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  }, [pathname, search]);

  return null;
}
