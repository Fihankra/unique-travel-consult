import type { Metadata } from "next";
import { Suspense } from "react";
import { Check, Pencil, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { Modal } from "@/components/admin/modal";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { inputClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { permissionGroups, permissionItems } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { deleteRole, saveRole } from "../team/actions";

export const metadata: Metadata = { title: "Roles" };

type Role = { id: string; key: string | null; name: string; description: string | null; permissions: string[] };

const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";

export default function RolesPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading roles…</p>}>
      <Roles />
    </Suspense>
  );
}

async function Roles() {
  await requireAdmin("/admin/roles");
  const supabase = await createClient();
  const [{ data: roles }, { data: members }] = await Promise.all([
    supabase.from("staff_roles").select("id, key, name, description, permissions").order("key", { nullsFirst: false }).order("name"),
    supabase.from("profiles").select("staff_role_id").not("staff_role_id", "is", null),
  ]);
  const count = (id: string) => (members ?? []).filter((m) => m.staff_role_id === id).length;

  const list = (roles ?? []) as Role[];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Roles</h1>
          <p className="mt-1 max-w-2xl text-sm">
            A role decides what someone can see and do in the dashboard. Changes apply the next time they open a page.
          </p>
        </div>
        <Modal
          wide
          title="New role"
          description="Name the role and tick what it can do. Anything left unticked stays hidden."
          triggerClassName={primary}
          trigger={
            <>
              <Plus className="h-4 w-4" /> New role
            </>
          }
        >
          <RoleForm />
        </Modal>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((r) => {
          const people = count(r.id);
          const isAdmin = r.key === "admin";
          const allowed = isAdmin ? permissionItems.length : r.permissions.length;
          return (
            <article key={r.id} className={`flex flex-col rounded-card border bg-white p-5 ${isAdmin ? "border-brand" : "border-line"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                    {isAdmin && <ShieldCheck className="h-5 w-5 shrink-0 text-brand-dark" />} {r.name}
                  </h2>
                  {r.description && <p className="mt-0.5 text-sm">{r.description}</p>}
                </div>
                <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
                  {people} {people === 1 ? "person" : "people"}
                </span>
              </div>

              <ul className="mt-4 mb-4 grid gap-1.5 text-sm sm:grid-cols-2">
                {permissionItems.map((p) => {
                  const on = isAdmin || r.permissions.includes(p.key);
                  return (
                    <li key={p.key} className={`flex items-center gap-2 ${on ? "text-ink" : "text-body/60"}`}>
                      {on ? <Check className="h-4 w-4 shrink-0 text-green-700" aria-label="Allowed" /> : <X className="h-4 w-4 shrink-0" aria-label="Not allowed" />}
                      {p.label}
                    </li>
                  );
                })}
                {isAdmin && (
                  <li className="flex items-center gap-2 text-ink">
                    <Check className="h-4 w-4 shrink-0 text-green-700" aria-label="Allowed" /> Manage team and roles
                  </li>
                )}
              </ul>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <span className="text-xs">
                  {isAdmin ? "Full access · can't be changed" : `${allowed} of ${permissionItems.length} permissions`}
                </span>
                {!isAdmin && (
                  <div className="flex items-center gap-2">
                    {people === 0 ? (
                      <ActionForm action={deleteRole} confirm={`Delete the ${r.name} role?`}>
                        <input type="hidden" name="roleId" value={r.id} />
                        <SubmitButton className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50" aria-label={`Delete ${r.name}`}>
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </SubmitButton>
                      </ActionForm>
                    ) : (
                      <span className="text-xs" title="Move its people to another role first">In use</span>
                    )}
                    <Modal
                      wide
                      title={`Edit ${r.name}`}
                      triggerLabel={`Edit ${r.name}`}
                      triggerClassName="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink/40"
                      trigger={
                        <>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </>
                      }
                    >
                      <RoleForm role={r} />
                    </Modal>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function RoleForm({ role }: { role?: Role }) {
  return (
    <ActionForm action={saveRole} closeOnSuccess className="grid gap-4">
      {role && <input type="hidden" name="roleId" value={role.id} />}
      <label className="grid gap-1 text-sm font-semibold text-ink">
        Name
        <input name="name" required maxLength={60} defaultValue={role?.name} placeholder="e.g. Visa officer" className={`${inputClass} w-full`} />
      </label>
      <label className="grid gap-1 text-sm font-semibold text-ink">
        Description
        <input name="description" maxLength={300} defaultValue={role?.description ?? ""} placeholder="What this person does" className={`${inputClass} w-full`} />
      </label>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-ink">Can access</legend>
        {permissionGroups.map((g) => (
          <div key={g.title} className="grid gap-1.5">
            <p className="text-xs font-semibold tracking-wide text-body uppercase">{g.title}</p>
            {g.items.map((p) => (
              <label key={p.key} className="flex items-start gap-2.5 text-sm text-ink">
                <input type="checkbox" name="permissions" value={p.key} defaultChecked={role?.permissions.includes(p.key)} className="mt-0.5 h-4 w-4 accent-ink" />
                <span>
                  <span className="font-medium">{p.label}</span>
                  <span className="block text-xs text-body">{p.hint}</span>
                </span>
              </label>
            ))}
          </div>
        ))}
        <p className="text-xs sm:col-span-2">Only admins can manage the team and roles.</p>
      </fieldset>
      <div className="flex justify-end">
        <SubmitButton className={primary}>{role ? "Save changes" : "Create role"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
