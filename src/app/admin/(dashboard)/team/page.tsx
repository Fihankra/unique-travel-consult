import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pencil, ShieldCheck, UserPlus } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { Modal } from "@/components/admin/modal";
import { Pagination, pageSize } from "@/components/admin/pagination";
import { SubmitButton } from "@/components/admin/submit-button";
import { inputClass } from "@/components/admin/ui";
import { pageNumber } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { timeAgo } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import { addStaff, changeRole, removeStaff, resetPassword } from "./actions";

export const metadata: Metadata = { title: "Team" };

type Role = { id: string; key: string | null; name: string };
type Member = { id: string; first_name: string | null; surname: string | null; email: string | null; created_at: string; staff_role_id: string };

const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";
const field = `${inputClass} w-full min-w-0`;
const fieldLabel = "grid min-w-0 gap-1 text-sm font-semibold text-ink";

export default function TeamPage(props: PageProps<"/admin/team">) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading the team…</p>}>
      <Team searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Team({ searchParams }: { searchParams: PageProps<"/admin/team">["searchParams"] }) {
  const me = await requireAdmin("/admin/team");
  const sp = await searchParams;
  const page = pageNumber(sp.page);
  const size = pageSize(sp.size);

  const supabase = await createClient();
  const [{ data: roles }, { data: members, count }, { data: admins }] = await Promise.all([
    supabase.from("staff_roles").select("id, key, name").order("key", { nullsFirst: false }).order("name"),
    supabase
      .from("profiles")
      .select("id, first_name, surname, email, created_at, staff_role_id", { count: "exact" })
      .not("staff_role_id", "is", null)
      .order("first_name")
      .range((page - 1) * size, page * size - 1),
    supabase.from("profiles").select("id, staff_roles!inner(key)").eq("staff_roles.key", "admin"),
  ]);
  const roleList = (roles ?? []) as Role[];
  const team = (members ?? []) as Member[];
  const total = count ?? 0;
  const adminCount = admins?.length ?? 0;
  const href = (n: number, sz: number) => {
    const p = new URLSearchParams();
    if (n > 1) p.set("page", String(n));
    if (sz !== 20) p.set("size", String(sz));
    return `/admin/team${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Team</h1>
          <p className="mt-1 text-sm">
            {total} {total === 1 ? "person" : "people"} with access. What each role can do is set on the{" "}
            <Link href="/admin/roles" className="font-semibold text-ink underline decoration-brand underline-offset-4">
              Roles
            </Link>{" "}
            page.
          </p>
        </div>
        <Modal
          title="Add someone to the team"
          description="They get an account straight away. Send them the email and temporary password yourself."
          triggerClassName={primary}
          trigger={
            <>
              <UserPlus className="h-4 w-4" /> Add someone
            </>
          }
        >
          <AddForm roles={roleList} />
        </Modal>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-xs text-body">
              <tr>
                <th className="px-4 py-3 font-semibold">Person</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Added</th>
                <th className="px-4 py-3 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {team.map((m) => {
                const isMe = m.id === me.id;
                const role = roleList.find((r) => r.id === m.staff_role_id);
                const isAdmin = role?.key === "admin";
                const lastAdmin = isAdmin && adminCount <= 1;
                const name = [m.first_name, m.surname].filter(Boolean).join(" ") || m.email || "Staff";
                return (
                  <tr key={m.id} className="hover:bg-surface/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">
                          {name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase())
                            .join("")}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-semibold text-ink">
                            <span className="truncate">{name}</span>
                            {isMe && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold">You</span>}
                          </p>
                          <p className="truncate text-xs">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${isAdmin ? "bg-brand-soft text-ink ring-brand/40" : "bg-surface text-ink ring-line"}`}>
                        {isAdmin && <ShieldCheck className="h-3.5 w-3.5" />}
                        {role?.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{timeAgo(m.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      {isMe ? (
                        <Link href="/admin/account" className="text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
                          My account
                        </Link>
                      ) : (
                        <Modal
                          title={name}
                          description={<span className="[overflow-wrap:anywhere]">{m.email}</span>}
                          triggerLabel={`Edit ${name}`}
                          triggerClassName="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink/40"
                          trigger={
                            <>
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </>
                          }
                        >
                          <EditMember member={m} name={name} roles={roleList} lastAdmin={lastAdmin} />
                        </Modal>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={page} size={size} total={total} noun="people" href={href} />
      </div>
    </div>
  );
}

function AddForm({ roles }: { roles: Role[] }) {
  return (
    <ActionForm action={addStaff} closeOnSuccess className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={fieldLabel}>
          First name
          <input name="firstName" required maxLength={80} autoComplete="off" className={field} />
        </label>
        <label className={fieldLabel}>
          Surname
          <input name="surname" maxLength={80} autoComplete="off" className={field} />
        </label>
      </div>
      <label className={fieldLabel}>
        Email
        <input name="email" type="email" required maxLength={200} autoComplete="off" className={field} />
      </label>
      <label className={fieldLabel}>
        Role
        <select name="roleId" required defaultValue={roles.find((r) => !r.key)?.id ?? ""} className={field}>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <label className={fieldLabel}>
        Temporary password
        <input name="password" type="text" required minLength={10} maxLength={72} autoComplete="off" className={field} />
        <span className="text-xs font-normal text-body">At least 10 characters with letters and numbers. They can change it under My account.</span>
      </label>
      <div className="flex justify-end">
        <SubmitButton className={primary}>Add to team</SubmitButton>
      </div>
    </ActionForm>
  );
}

function EditMember({ member, name, roles, lastAdmin }: { member: Member; name: string; roles: Role[]; lastAdmin: boolean }) {
  return (
    <div className="grid gap-6">
      <section>
        <h3 className="text-sm font-bold">Role</h3>
        {lastAdmin ? (
          <p className="mt-1 text-sm">{name} is the only admin, so their role can&apos;t change. Make someone else an admin first.</p>
        ) : (
          <ActionForm action={changeRole} closeOnSuccess className="mt-2 flex flex-wrap gap-2">
            <input type="hidden" name="profileId" value={member.id} />
            <select name="roleId" defaultValue={member.staff_role_id} aria-label={`Role for ${name}`} className={`${field} flex-1 sm:w-auto`}>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <SubmitButton className={primary}>Save role</SubmitButton>
          </ActionForm>
        )}
      </section>

      <section className="border-t border-line pt-5">
        <h3 className="text-sm font-bold">Set a new password</h3>
        <p className="mt-0.5 text-xs">For when they&apos;ve forgotten it. Send the new one to them privately.</p>
        <ActionForm action={resetPassword} closeOnSuccess className="mt-2 flex flex-wrap gap-2">
          <input type="hidden" name="profileId" value={member.id} />
          <input name="password" type="text" autoComplete="off" required minLength={10} maxLength={72} placeholder="New password" aria-label={`New password for ${name}`} className={`${field} flex-1`} />
          <SubmitButton className={primary}>Set password</SubmitButton>
        </ActionForm>
      </section>

      {!lastAdmin && (
        <section className="rounded-lg border border-red-200 bg-red-50/60 p-4">
          <h3 className="text-sm font-bold text-red-800">Remove access</h3>
          <p className="mt-0.5 text-xs text-red-800/80">They can no longer log in to the dashboard. Their notes and history stay.</p>
          <ActionForm action={removeStaff} closeOnSuccess confirm={`Remove ${name}'s access to the dashboard?`} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="profileId" value={member.id} />
            <SubmitButton className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800">Remove {name.split(" ")[0]}</SubmitButton>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
