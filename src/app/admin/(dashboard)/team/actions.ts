"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { isPermission } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { createAuthUser, setAuthPassword } from "@/lib/supabase/service";

const name = z.string().trim().max(80);
const password = z
  .string()
  .min(10, { error: "Use at least 10 characters for the password." })
  .max(72, { error: "Use 72 characters or fewer for the password." })
  .regex(/[a-z]/i, { error: "The password needs at least one letter." })
  .regex(/\d/, { error: "The password needs at least one number." });

const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form.";

// Database safeguards raise readable messages; pass those on, hide anything else.
function dbError(error: { message?: string; code?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.message?.includes("at least one admin")) return "There must always be at least one admin. Make someone else an admin first.";
  if (error.message?.includes("Admin role")) return error.message;
  if (error.code === "23505") return "A role with that name already exists.";
  if (error.code === "23503") return "This role is still given to someone. Move them to another role first.";
  console.error(error);
  return fallback;
}

const done = (ok: string): FormState => {
  refresh();
  return { ok, at: Date.now() };
};

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------
const addSchema = z.object({
  firstName: name.min(1, { error: "Enter their first name." }),
  surname: name,
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase().max(200),
  roleId: z.uuid({ error: "Choose a role." }),
  password,
});

export async function addStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = addSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { firstName, surname, email, roleId } = parsed.data;

  const supabase = await createClient();
  const { data: role } = await supabase.from("staff_roles").select("id, name").eq("id", roleId).maybeSingle();
  if (!role) return { error: "That role no longer exists." };

  const created = await createAuthUser(email, parsed.data.password, { first_name: firstName, surname: surname || undefined });
  if (created.error) return { error: created.error };

  let profileId = created.id;
  if (created.exists) {
    // Someone already has an account with this email (for example a student): give it staff access.
    const { data: existing } = await supabase.from("profiles").select("id, staff_role_id").eq("email", email).maybeSingle();
    if (!existing) return { error: "An account with that email exists but could not be found. Please try again." };
    if (existing.staff_role_id) return { error: "That person is already on the team." };
    profileId = existing.id;
  }

  const { error } = await supabase
    .from("profiles")
    .update({ staff_role_id: role.id, first_name: firstName, surname: surname || null })
    .eq("id", profileId!);
  if (error) return { error: dbError(error, "Their access could not be saved. Please try again.") };

  return done(
    created.exists
      ? `${firstName} already had an account, so they keep their own password. They can now log in as ${role.name}.`
      : `${firstName} was added as ${role.name}. Send them the email and password so they can log in, then ask them to change the password.`,
  );
}

const memberSchema = z.object({ profileId: z.uuid() });

export async function changeRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const parsed = memberSchema.extend({ roleId: z.uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Choose a role." };
  if (parsed.data.profileId === me.id) return { error: "You can't change your own role. Ask another admin." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ staff_role_id: parsed.data.roleId })
    .eq("id", parsed.data.profileId)
    .not("staff_role_id", "is", null)
    .select("id");
  if (error) return { error: dbError(error, "The role could not be changed. Please try again.") };
  if (!data?.length) return { error: "That person is no longer on the team." };
  return done("Role updated.");
}

export async function removeStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const parsed = memberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Something went wrong. Please reload the page." };
  if (parsed.data.profileId === me.id) return { error: "You can't remove yourself. Ask another admin." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ staff_role_id: null }).eq("id", parsed.data.profileId);
  if (error) return { error: dbError(error, "Their access could not be removed. Please try again.") };
  return done("Access removed. Their notes and history stay in place.");
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = memberSchema.extend({ password }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const { data: member } = await supabase.from("profiles").select("id, first_name, staff_role_id").eq("id", parsed.data.profileId).maybeSingle();
  if (!member?.staff_role_id) return { error: "That person is no longer on the team." };

  const res = await setAuthPassword(member.id, parsed.data.password);
  if (res.error) return { error: res.error };
  return done(`New password set${member.first_name ? ` for ${member.first_name}` : ""}. Send it to them privately.`);
}

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------
const roleSchema = z.object({
  roleId: z.uuid().optional(),
  name: name.min(1, { error: "Give the role a name." }).max(60),
  description: z.string().trim().max(300).optional(),
});

export async function saveRole(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = roleSchema.safeParse({
    roleId: formData.get("roleId") || undefined,
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const permissions = formData.getAll("permissions").map(String).filter(isPermission);
  const row = { name: parsed.data.name, description: parsed.data.description || null, permissions };

  const supabase = await createClient();
  if (parsed.data.roleId) {
    const { data: current } = await supabase.from("staff_roles").select("key").eq("id", parsed.data.roleId).maybeSingle();
    if (!current) return { error: "That role no longer exists." };
    if (current.key === "admin") return { error: "The Admin role always has full access and can't be changed." };
    const { error } = await supabase.from("staff_roles").update(row).eq("id", parsed.data.roleId);
    if (error) return { error: dbError(error, "The role could not be saved. Please try again.") };
    return done(`${row.name} saved.`);
  }

  const { error } = await supabase.from("staff_roles").insert(row);
  if (error) return { error: dbError(error, "The role could not be created. Please try again.") };
  return done(`${row.name} created. You can now give it to people on the Team page.`);
}

export async function deleteRole(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const roleId = z.uuid().safeParse(formData.get("roleId"));
  if (!roleId.success) return { error: "Something went wrong. Please reload the page." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("staff_roles").delete().eq("id", roleId.data).select("id");
  if (error) return { error: dbError(error, "The role could not be deleted. Please try again.") };
  if (!data?.length) return { error: "That role can't be deleted." };
  return done("Role deleted.");
}
