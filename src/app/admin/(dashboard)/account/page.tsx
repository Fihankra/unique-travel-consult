import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { Panel, inputClass } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { permissionLabel } from "@/lib/permissions";
import { changeMyPassword, updateMyName } from "./actions";

export const metadata: Metadata = { title: "My account" };

const btn = "justify-self-start rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";
const label = "grid gap-1 text-sm font-semibold text-ink";

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading your account…</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const me = await requireStaff("/admin/account");
  return (
    <>
      <h1 className="text-3xl font-extrabold">My account</h1>
      <p className="mt-1 text-sm [overflow-wrap:anywhere]">
        Signed in as <span className="font-semibold text-ink">{me.email}</span> · {me.roleName}
      </p>

      <div className="mt-6 grid max-w-4xl gap-6 lg:grid-cols-2">
        <Panel title="Change password">
          <ActionForm action={changeMyPassword} resetOnSuccess className="grid gap-3">
            {/* Lets password managers save the new password against the right account. */}
            <input type="email" name="username" autoComplete="username" defaultValue={me.email ?? ""} hidden readOnly />
            <label className={label}>
              Current password
              <input name="current" type="password" required autoComplete="current-password" className={inputClass} />
            </label>
            <label className={label}>
              New password
              <input name="next" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={inputClass} />
              <span className="text-xs font-normal text-body">At least 10 characters with letters and numbers.</span>
            </label>
            <label className={label}>
              Confirm new password
              <input name="confirm" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={inputClass} />
            </label>
            <SubmitButton className={btn}>Change password</SubmitButton>
          </ActionForm>
        </Panel>

        <div className="grid content-start gap-6">
          <Panel title="Your details">
            <ActionForm action={updateMyName} className="grid gap-3">
              <label className={label}>
                First name
                <input name="firstName" required maxLength={80} defaultValue={me.firstName ?? ""} className={inputClass} />
              </label>
              <label className={label}>
                Surname
                <input name="surname" maxLength={80} defaultValue={me.surname ?? ""} className={inputClass} />
              </label>
              <label className={label}>
                Phone / WhatsApp
                <input name="phone" type="tel" maxLength={30} defaultValue={me.phone ?? ""} placeholder="+44 7…" className={inputClass} />
                <span className="text-xs font-normal text-body">Students you look after see this so they can call or WhatsApp you. Include the country code.</span>
              </label>
              <SubmitButton className={btn}>Save details</SubmitButton>
            </ActionForm>
          </Panel>

          <Panel title="Your access">
            {me.isAdmin ? (
              <p className="text-sm">You&apos;re an admin, so you can see and do everything, including managing the team and roles.</p>
            ) : (
              <ul className="grid gap-1 text-sm text-ink">
                {me.permissions.length ? me.permissions.map((p) => <li key={p}>{permissionLabel(p)}</li>) : <li>No pages yet. Ask an admin to update your role.</li>}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
