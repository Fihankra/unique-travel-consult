import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { requireStudent, signedInByLinkRecently } from "@/lib/student";
import { setFirstPassword } from "../actions";

export const metadata: Metadata = { title: "Welcome" };

const field = "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";

export default function WelcomePage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
      <Welcome />
    </Suspense>
  );
}

async function Welcome() {
  const s = await requireStudent("/portal/welcome");
  if (!(await signedInByLinkRecently())) redirect("/portal/account");
  return (
    <div className="mx-auto w-full max-w-md">
      <section className="rounded-card border border-line bg-white p-7">
        <h1 className="text-2xl font-extrabold">Welcome, {s.firstName || s.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm">Choose a password so you can sign in next time with {s.email}.</p>
        <ActionForm action={setFirstPassword} className="mt-6 grid gap-4">
          <input type="email" name="username" autoComplete="username" defaultValue={s.email ?? ""} hidden readOnly />
          <label className="grid gap-1.5 text-sm font-semibold text-ink">
            Password
            <input name="next" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={field} />
            <span className="text-xs font-normal text-body">At least 10 characters with letters and numbers.</span>
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-ink">
            Confirm password
            <input name="confirm" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={field} />
          </label>
          <SubmitButton className="rounded-full bg-ink px-6 py-3 font-semibold text-white hover:bg-ink-dark">Save and open my portal</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );
}
