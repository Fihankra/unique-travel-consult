"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";
import { studentSignIn, type LoginState } from "./actions";

const field = "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30";

export function StudentLoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(studentSignIn, {});
  const params = useSearchParams();
  const linkError = params.get("error") === "link";

  return (
    <form action={action} className="mt-6 grid gap-4">
      {(state.error || linkError) && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          {state.error ?? "That sign-in link has expired or was already used. Sign in with your password, or ask for a new link."}
        </p>
      )}
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      <label className="grid gap-1.5 text-sm font-semibold text-ink">
        Email
        <input name="email" type="email" autoComplete="username" required defaultValue={state.email} className={field} />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold text-ink">
        <span className="flex items-center justify-between">
          Password
          <Link href="/login/forgot" className="text-xs font-semibold text-ink underline decoration-brand underline-offset-4">
            Forgot password?
          </Link>
        </span>
        <input name="password" type="password" autoComplete="current-password" required className={field} />
      </label>
      <button type="submit" disabled={pending} className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 font-semibold text-white transition hover:bg-ink-dark disabled:opacity-60">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />} Sign in
      </button>
    </form>
  );
}
