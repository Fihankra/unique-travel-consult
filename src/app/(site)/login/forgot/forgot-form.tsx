"use client";

import { useActionState } from "react";
import { Loader2, Mail } from "lucide-react";
import { requestLoginLink, type LoginState } from "../actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLoginLink, {});
  if (state.ok) return <p className="mt-6 rounded-lg bg-green-50 px-4 py-3 text-sm font-medium text-green-800" role="status">{state.ok}</p>;
  return (
    <form action={action} className="mt-6 grid gap-4">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          {state.error}
        </p>
      )}
      <label className="grid gap-1.5 text-sm font-semibold text-ink">
        Email
        <input name="email" type="email" autoComplete="email" required className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30" />
      </label>
      <input name="hp_forgot_x9" tabIndex={-1} autoComplete="one-time-code" className="hidden" aria-hidden />
      <button type="submit" disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink-dark disabled:opacity-60">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send me a link
      </button>
    </form>
  );
}
