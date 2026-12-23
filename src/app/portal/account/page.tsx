import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { requireStudent } from "@/lib/student";
import { changeMyPassword, updateMyName } from "../actions";

export const metadata: Metadata = { title: "My account" };

const field = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";
const lbl = "grid gap-1 text-sm font-semibold text-ink";
const btn = "justify-self-start rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const s = await requireStudent("/portal/account");
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">My account</h1>
        <p className="mt-1 text-sm [overflow-wrap:anywhere]">Signed in as {s.email}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-card border border-line bg-white p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Change password</h2>
          <ActionForm action={changeMyPassword} resetOnSuccess className="grid gap-3">
            <input type="email" name="username" autoComplete="username" defaultValue={s.email ?? ""} hidden readOnly />
            <label className={lbl}>
              Current password
              <input name="current" type="password" required autoComplete="current-password" className={field} />
            </label>
            <label className={lbl}>
              New password
              <input name="next" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={field} />
              <span className="text-xs font-normal text-body">At least 10 characters with letters and numbers.</span>
            </label>
            <label className={lbl}>
              Confirm new password
              <input name="confirm" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={field} />
            </label>
            <SubmitButton className={btn}>Change password</SubmitButton>
          </ActionForm>
        </section>
        <section className="h-fit rounded-card border border-line bg-white p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Your name</h2>
          <ActionForm action={updateMyName} className="grid gap-3">
            <label className={lbl}>
              First name
              <input name="firstName" required maxLength={80} defaultValue={s.firstName ?? ""} className={field} />
            </label>
            <label className={lbl}>
              Surname
              <input name="surname" maxLength={80} defaultValue={s.surname ?? ""} className={field} />
            </label>
            <SubmitButton className={btn}>Save</SubmitButton>
          </ActionForm>
        </section>
      </div>
    </div>
  );
}
