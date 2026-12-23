import type { Metadata } from "next";
import { Suspense } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { Panel, inputClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { permissionGroups, permissionItems } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { deleteRole, saveRole } from "../team/actions";

export const metadata: Metadata = { title: "Roles" };

type Role = { id: string; key: string | null; name: string; description: string | null; permissions: string[] };

const btn = "rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";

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

  return (
    <>
      <h1 className="text-3xl font-extrabold">Roles</h1>
      <p className="mt-1 max-w-2xl text-sm">
        A role decides what someone can see and do in the dashboard. Admins can do everything, including adding people and changing roles. Changes apply
        the next time the person opens a page.
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_22rem]">
        <section className="grid content-start gap-4" aria-label="Roles">
          {((roles ?? []) as Role[]).map((r) => {
            const people = count(r.id);
            if (r.key === "admin") {
              return (
                <article key={r.id} className="rounded-card border border-line bg-white p-5">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                    <ShieldCheck className="h-5 w-5 text-brand-dark" /> {r.name}
                    <span className="text-sm font-medium text-body">· {people} {people === 1 ? "person" : "people"}</span>
                  </h2>
                  <p className="mt-1 text-sm">
                    {r.description} This role can&apos;t be changed or deleted, and there must always be at least one admin.
                  </p>
                </article>
              );
            }
            return (
              <article key={r.id} className="rounded-card border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-ink">
                      {r.name} <span className="text-sm font-medium text-body">· {people} {people === 1 ? "person" : "people"}</span>
                    </h2>
                    {r.description && <p className="mt-0.5 text-sm">{r.description}</p>}
                  </div>
                </div>
                <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                  {permissionItems.map((p) => {
                    const on = r.permissions.includes(p.key);
                    return (
                      <li key={p.key} className={`flex items-center gap-2 ${on ? "text-ink" : "text-body/70"}`}>
                        {on ? <Check className="h-4 w-4 text-green-700" aria-label="Allowed" /> : <X className="h-4 w-4" aria-label="Not allowed" />}
                        {p.label}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-line pt-4">
                  <details className="w-full">
                    <summary className="cursor-pointer list-none text-sm font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
                      Edit role
                    </summary>
                    <RoleForm role={r} />
                  </details>
                  {people === 0 ? (
                    <ActionForm action={deleteRole} confirm={`Delete the ${r.name} role?`}>
                      <input type="hidden" name="roleId" value={r.id} />
                      <SubmitButton className="text-sm font-semibold text-red-700 underline decoration-red-300 decoration-2 underline-offset-4">Delete role</SubmitButton>
                    </ActionForm>
                  ) : (
                    <p className="text-xs">To delete this role, move its people to another role first.</p>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <Panel title="New role" className="h-fit">
          <RoleForm />
        </Panel>
      </div>
    </>
  );
}

function RoleForm({ role }: { role?: Role }) {
  return (
    <ActionForm action={saveRole} resetOnSuccess={!role} className="mt-3 grid gap-3">
      {role && <input type="hidden" name="roleId" value={role.id} />}
      <label className="grid gap-1 text-sm font-semibold text-ink">
        Name
        <input name="name" required maxLength={60} defaultValue={role?.name} placeholder="e.g. Visa officer" className={inputClass} />
      </label>
      <label className="grid gap-1 text-sm font-semibold text-ink">
        Description
        <input name="description" maxLength={300} defaultValue={role?.description ?? ""} placeholder="What this person does" className={inputClass} />
      </label>
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold text-ink">Can access</legend>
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
        <p className="text-xs">Anything left unticked is hidden from this role. Only admins can manage the team and roles.</p>
      </fieldset>
      <SubmitButton className={`${btn} justify-self-start`}>{role ? "Save role" : "Create role"}</SubmitButton>
    </ActionForm>
  );
}
