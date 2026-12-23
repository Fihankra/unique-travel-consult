"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { emailConfigured, emails, sendEmail } from "@/lib/email";
import { signInLink } from "@/lib/links";
import { logSecurityEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";
import { generateAuthLink } from "@/lib/supabase/service";

export type LoginState = { error?: string; email?: string; ok?: string };

const schema = z.object({
  email: z.email({ error: "Enter your email address." }).trim().toLowerCase().max(200),
  password: z.string().min(1, { error: "Enter your password." }).max(200),
});

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/portal") && !s.startsWith("//") ? s : "/portal";
};

export async function studentSignIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = schema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter your email and password.", email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    await logSecurityEvent(await headers(), { kind: "failed_login", method: "POST", path: "/login", detail: `Student login failed for ${parsed.data.email}` });
    return { error: "That email and password don't match. If you haven't set a password yet, use the link we sent you.", email };
  }

  const [{ data: profile }, { data: app }] = await Promise.all([
    supabase.from("profiles").select("staff_role_id").eq("id", data.user.id).maybeSingle(),
    supabase.from("applications").select("id").eq("applicant_id", data.user.id).not("approved_at", "is", null).limit(1).maybeSingle(),
  ]);
  if (!app) {
    if (profile?.staff_role_id) redirect("/admin");
    await supabase.auth.signOut();
    return { error: "Your student portal isn't ready yet. We'll email you as soon as you're approved.", email };
  }
  redirect(safeNext(formData.get("next")));
}

export async function studentSignOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// Always answers the same way, so it can't be used to find out who has an account.
export async function requestLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = z.email().trim().toLowerCase().max(200).safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Enter your email address." };
  if (formData.get("hp_forgot_x9")) return { ok: "If that email has a student portal, we've sent it a sign-in link." }; // honeypot

  if (!emailConfigured()) {
    return { error: "We can't send emails just yet. Please ask your consultant for a new sign-in link, or message us on WhatsApp." };
  }
  const link = await generateAuthLink("recovery", parsed.data);
  if (link.tokenHash) {
    const url = await signInLink(link.tokenHash, link.verifyType ?? "recovery");
    await sendEmail({ to: parsed.data, ...emails.loginLink("there", url) });
  } else {
    await logSecurityEvent(await headers(), { kind: "failed_login", method: "POST", path: "/login/forgot", detail: `Sign-in link requested for unknown email ${parsed.data}` });
  }
  return { ok: "If that email has a student portal, we've sent it a sign-in link. It works once and expires soon." };
}
