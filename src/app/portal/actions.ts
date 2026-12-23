"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/admin/action-form";
import { requireStudent, signedInByLinkRecently } from "@/lib/student";
import { ACCEPTED_FILES, MAX_FILE_BYTES } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

const fail = (error: string): FormState => ({ error, at: Date.now() });

// Files go straight from the browser to storage (into the student's own folder); this records them.
export async function recordUpload(formData: FormData): Promise<{ error?: string }> {
  const student = await requireStudent("/portal/documents");
  const parsed = z
    .object({
      requestId: z.uuid(),
      path: z.string().min(1).max(400),
      name: z.string().trim().min(1).max(200),
      size: z.coerce.number().int().min(1).max(MAX_FILE_BYTES),
      type: z.string().refine((t) => ACCEPTED_FILES.includes(t)),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "That file can't be used. Upload a PDF, JPG or PNG up to 10 MB." };
  const prefix = `${student.id}/${student.application.id}/${parsed.data.requestId}/`;
  if (!parsed.data.path.startsWith(prefix) || parsed.data.path.includes("..")) return { error: "Upload failed. Please try again." };

  const supabase = await createClient();
  const { error } = await supabase.from("documents").insert({
    application_id: student.application.id,
    request_id: parsed.data.requestId,
    file_path: parsed.data.path,
    file_name: parsed.data.name,
    file_size: parsed.data.size,
    mime_type: parsed.data.type,
  });
  if (error) {
    console.error(error);
    await supabase.storage.from("documents").remove([parsed.data.path]);
    return { error: "This item can't take new files right now. Please refresh the page." };
  }
  refresh();
  return {};
}

export async function removeUpload(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireStudent("/portal/documents");
  const id = z.uuid().safeParse(formData.get("documentId"));
  if (!id.success) return fail("Something went wrong. Please refresh the page.");
  const supabase = await createClient();
  const { data: doc } = await supabase.from("documents").select("id, file_path").eq("id", id.data).maybeSingle();
  if (!doc) return fail("That file is already gone.");
  const { data: deleted, error } = await supabase.from("documents").delete().eq("id", doc.id).select("id");
  if (error || !deleted?.length) return fail("Approved documents can't be removed. Message your consultant if something needs to change.");
  await supabase.storage.from("documents").remove([doc.file_path]);
  refresh();
  return { ok: "File removed.", at: Date.now() };
}

export async function sendMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const student = await requireStudent("/portal/messages");
  const body = z.string().trim().min(1, { error: "Write a message." }).max(4000).safeParse(formData.get("body"));
  if (!body.success) return fail(body.error.issues[0]?.message ?? "Write a message.");
  const supabase = await createClient();
  const { error } = await supabase.from("application_messages").insert({ application_id: student.application.id, body: body.data });
  if (error) return fail("Your message could not be sent. Please try again.");
  await supabase.rpc("mark_messages_read", { p_application: student.application.id });
  refresh();
  return { ok: "Sent.", at: Date.now() };
}

export async function updateMyName(_prev: FormState, formData: FormData): Promise<FormState> {
  const student = await requireStudent("/portal/account");
  const parsed = z
    .object({ firstName: z.string().trim().min(1, { error: "Enter your first name." }).max(80), surname: z.string().trim().max(80) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ first_name: parsed.data.firstName, surname: parsed.data.surname || null }).eq("id", student.id);
  if (error) return fail("Your name could not be saved. Please try again.");
  refresh();
  return { ok: "Saved.", at: Date.now() };
}

const newPassword = z
  .string()
  .min(10, { error: "Use at least 10 characters." })
  .max(72, { error: "Use 72 characters or fewer." })
  .regex(/[a-z]/i, { error: "Include at least one letter." })
  .regex(/\d/, { error: "Include at least one number." });

export async function changeMyPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const student = await requireStudent("/portal/account");
  const parsed = z
    .object({ current: z.string().min(1, { error: "Enter your current password." }), next: newPassword, confirm: z.string() })
    .refine((v) => v.next === v.confirm, { error: "The new passwords don't match." })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  if (!student.email) return fail("Your account has no email address. Please contact your consultant.");
  const supabase = await createClient();
  const check = await supabase.auth.signInWithPassword({ email: student.email, password: parsed.data.current });
  if (check.error) return fail("Your current password is not right.");
  const { error } = await supabase.auth.updateUser({ password: parsed.data.next });
  if (error) return fail(error.code === "weak_password" ? "That password is too weak. Try a longer one." : "Your password could not be changed. Please try again.");
  return { ok: "Password changed.", at: Date.now() };
}

// First visit from an invite (or a forgotten-password link): choose a password.
export async function setFirstPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireStudent("/portal/welcome");
  if (!(await signedInByLinkRecently())) return fail("For your security, open the link from your email again, or change your password under My account.");
  const parsed = z
    .object({ next: newPassword, confirm: z.string() })
    .refine((v) => v.next === v.confirm, { error: "The passwords don't match." })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.next });
  if (error) return fail(error.code === "weak_password" ? "That password is too weak. Try a longer one." : "Your password could not be saved. Please try again.");
  redirect("/portal");
}
