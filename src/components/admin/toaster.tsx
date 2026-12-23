"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

const EVENT = "admin-toast";

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

// Shows short success messages, e.g. after a dialog closes.
export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string }[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const id = Date.now() + Math.random();
      setItems((list) => [...list.slice(-2), { id, message: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 6000);
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 grid w-[min(24rem,calc(100vw-2rem))] gap-2" role="status" aria-live="polite">
      {items.map((t) => (
        <p key={t.id} className="pointer-events-auto flex items-start gap-2.5 rounded-card bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {t.message}
        </p>
      ))}
    </div>
  );
}
