import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { Panel, inputClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { timeAgo } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import { addStaff, changeRole, removeStaff, resetPassword } from "./actions";

export const metadata: Metadata = { title: "Team" };

type Role = { id: string; key: string | null; name: string };
type Member = { id: string; first_name: string | null; surname: string | null; email: string | null; created_at: string; staff_role_id: string };

const btn = "rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";
const linkBtn = "text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4";

export default function TeamPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading the team…</p>}>
      <Team />
    </Suspense>
  );
}

async function Team() {
  const me = await requireAdmin("/admin/team");
  const supabase = await createClient();
  const [{ data: roles }, { data: members }] = await Promise.all([
    supabase.from("staff_roles").select("id, key, name").order("key", { nullsFirst: false }).order("name"),
    supabase
      .from("profiles")
      .select("id, first_name, surname, email, created_at, staff_role_id")
      .not("staff_role_id", "is", null)
      .order("first_name"),
  ]);
  const roleList = (roles ?? []) as Role[];
  const team = (members ?? []) as Member[];
  const adminRole = roleList.find((r) => r.key === "admin");
  const adminCount = team.filter((m) => m.staff_role_id === adminRole?.id).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Team</h1>
          <p className="mt-1 text-sm">
            {team.length} {team.length === 1 ? "person" : "people"} with access. What each role can do is set on the{" "}
            <Link href="/admin/roles" className="font-semibold text-ink underline decoration-brand underline-offset-4">
              Roles
            </Link>{" "}
            page.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_22rem]">
        <section className="grid content-start gap-3" aria-label="Team members">
          {team.map((m) => {
            const isMe = m.id === me.id;
            const role = roleList.find((r) => r.id === m.staff_role_id);
            const lastAdmin = role?.key === "admin" && adminCount <= 1;
            const name = [m.first_name, m.surname].filter(Boolean).join(" ") || m.email || "Staff";
            return (
              <article key={m.id} className="rounded-card border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-display text-lg font-bold text-ink">
                      {name}
                      {isMe && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold">You</span>}
                      {role?.key === "admin" && <ShieldCheck className="h-4 w-4 text-brand-dark" aria-label="Admin" />}
                    </p>
                    <p className="text-sm [overflow-wrap:anywhere]">{m.email}</p>
                    <p className="mt-0.5 text-xs">Account created {timeAgo(m.created_at)}</p>
                  </div>
                  {isMe || lastAdmin ? (
                    <p className="text-sm">
                      <span className="font-semibold text-ink">{role?.name}</span>
                      <span className="block text-xs">{isMe ? "Another admin can change your role." : "The only admin can't be changed."}</span>
                    </p>
                  ) : (
                    <ActionForm action={changeRole} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="profileId" value={m.id} />
                      <label className="sr-only" htmlFor={`role-${m.id}`}>
                        Role for {name}
                      </label>
                      <select id={`role-${m.id}`} name="roleId" defaultValue={m.staff_role_id} className={inputClass}>
                        {roleList.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                      <SubmitButton className={btn}>Save</SubmitButton>
                    </ActionForm>
                  )}
                </div>

                {!isMe && (
                  <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-line pt-4">
                    <details className="group min-w-0">
                      <summary className={`${linkBtn} cursor-pointer list-none`}>Set a new password</summary>
                      <ActionForm action={resetPassword} resetOnSuccess className="mt-3 flex flex-wrap items-center gap-2">
                        <input type="hidden" name="profileId" value={m.id} />
                        <label className="sr-only" htmlFor={`pw-${m.id}`}>
                          New password for {name}
                        </label>
                        <input id={`pw-${m.id}`} name="password" type="text" autoComplete="off" required minLength={10} maxLength={72} placeholder="New password" className={inputClass} />
                        <SubmitButton className={btn}>Set password</SubmitButton>
                      </ActionForm>
                    </details>
                    {!lastAdmin && (
                      <ActionForm action={removeStaff} confirm={`Remove ${name}'s access to the dashboard?`} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="profileId" value={m.id} />
                        <SubmitButton className="text-sm font-semibold text-red-700 underline decoration-red-300 decoration-2 underline-offset-4">Remove access</SubmitButton>
                      </ActionForm>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>

        <Panel title="Add someone" className="h-fit">
          <ActionForm action={addStaff} resetOnSuccess className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm font-semibold text-ink">
                First name
                <input name="firstName" required maxLength={80} autoComplete="off" className={inputClass} />
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Surname
                <input name="surname" maxLength={80} autoComplete="off" className={inputClass} />
              </label>
            </div>
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Email
              <input name="email" type="email" required maxLength={200} autoComplete="off" className={inputClass} />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Role
              <select name="roleId" required defaultValue={roleList.find((r) => !r.key)?.id ?? ""} className={inputClass}>
                {roleList.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Temporary password
              <input name="password" type="text" required minLength={10} maxLength={72} autoComplete="off" className={inputClass} />
              <span className="text-xs font-normal text-body">At least 10 characters with letters and numbers. They can change it from My account.</span>
            </label>
            <SubmitButton className={`${btn} mt-1 justify-self-start`}>Add to team</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
