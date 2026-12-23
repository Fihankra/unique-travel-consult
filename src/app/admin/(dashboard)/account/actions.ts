"use server";

import { headers } from "next/headers";
import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/admin/action-form";
import { requireStaff } from "@/lib/auth";
import { logSecurityEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

const nameSchema = z.object({
  firstName: z.string().trim().min(1, { error: "Enter your first name." }).max(80),
  surname: z.string().trim().max(80),
  phone: z.string().trim().max(30).regex(/^[+\d\s()-]*$/, { error: "Use digits, spaces and + only for the phone number." }),
});

export async function updateMyName(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireStaff("/admin/account");
  const parsed = nameSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ first_name: parsed.data.firstName, surname: parsed.data.surname || null, phone: parsed.data.phone || null })
    .eq("id", me.id);
  if (error) {
    console.error(error);
    return { error: "Your name could not be saved. Please try again." };
  }
  refresh();
  return { ok: "Details saved.", at: Date.now() };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, { error: "Enter your current password." }).max(200),
    next: z
      .string()
      .min(10, { error: "Use at least 10 characters for the new password." })
      .max(72, { error: "Use 72 characters or fewer." })
      .regex(/[a-z]/i, { error: "The new password needs at least one letter." })
      .regex(/\d/, { error: "The new password needs at least one number." }),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { error: "The new passwords don't match.", path: ["confirm"] })
  .refine((v) => v.next !== v.current, { error: "Choose a password that's different from the current one.", path: ["next"] });

export async function changeMyPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireStaff("/admin/account");
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!me.email) return { error: "Your account has no email address. Ask an admin to set your password." };

  const supabase = await createClient();
  // Check the current password first, so an unattended session can't be used to take over the account.
  const check = await supabase.auth.signInWithPassword({ email: me.email, password: parsed.data.current });
  if (check.error) {
    await logSecurityEvent(await headers(), { kind: "failed_login", method: "POST", path: "/admin/account", detail: `Wrong current password when changing password for ${me.email}` });
    return { error: "Your current password is not right." };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.next });
  if (error) {
    if (error.code === "weak_password") return { error: "That password is too weak. Try a longer one." };
    console.error(error);
    return { error: "Your password could not be changed. Please try again." };
  }
  return { ok: "Password changed. Use the new one next time you log in.", at: Date.now() };
}
