"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const isTyping = () => {
  const el = document.activeElement;
  return !!el && (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || (el.tagName === "INPUT" && (el as HTMLInputElement).type !== "checkbox") || (el as HTMLElement).isContentEditable);
};

// Re-renders the current page when rows in `tables` change, so staff see new leads, messages and
// visits without reloading. Realtime only sends rows the signed-in person can read (RLS).
// Changes are grouped (one refresh per `delay`), and the refresh waits while someone is typing or has a dialog open so it
// never interrupts them.
export function LiveRefresh({ tables, channel = "live", delay = 1500 }: { tables: string[]; channel?: string; delay?: number }) {
  const router = useRouter();
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const key = tables.join(",");

  useEffect(() => {
    const busy = () => isTyping() || !!document.querySelector("dialog[open]") || document.visibilityState === "hidden";
    const flush = () => {
      if (!pending.current || busy()) return;
      pending.current = false;
      router.refresh();
    };
    // At most one refresh per `delay`, even when changes keep arriving (e.g. busy visitor traffic).
    const schedule = () => {
      pending.current = true;
      if (timer.current) return;
      timer.current = setTimeout(() => {
        timer.current = null;
        flush();
      }, delay);
    };

    const supabase = createClient();
    let sub = supabase.channel(`${channel}:${crypto.randomUUID()}`);
    for (const table of key.split(",")) {
      sub = sub.on("postgres_changes", { event: "*", schema: "public", table }, schedule);
    }
    sub.subscribe();

    // Catch up once the person stops typing, closes a dialog or comes back to the tab.
    const retry = () => setTimeout(flush, 300);
    document.addEventListener("focusout", retry);
    document.addEventListener("visibilitychange", retry);
    document.addEventListener("close", retry, true);

    return () => {
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("focusout", retry);
      document.removeEventListener("visibilitychange", retry);
      document.removeEventListener("close", retry, true);
      supabase.removeChannel(sub);
    };
  }, [key, channel, delay, router]);

  return null;
}
