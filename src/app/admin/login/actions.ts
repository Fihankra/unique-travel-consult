"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logSecurityEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

const schema = z.object({
  email: z.email({ error: "Enter your email address." }).trim().max(200),
  password: z.string().min(1, { error: "Enter your password." }).max(200),
});

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/admin") && !s.startsWith("//") ? s : "/admin/analytics";
};

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = schema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { error: z.flattenError(parsed.error).fieldErrors.email?.[0] ?? "Enter your email and password.", email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    await logSecurityEvent(await headers(), { kind: "failed_login", method: "POST", path: "/admin/login", detail: `Wrong email or password for ${parsed.data.email}` });
    return { error: "That email and password don't match a staff account.", email };
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "counsellor") {
    await supabase.auth.signOut();
    await logSecurityEvent(await headers(), { kind: "failed_login", method: "POST", path: "/admin/login", detail: `Non-staff account tried to sign in: ${parsed.data.email}` });
    return { error: "This account doesn't have staff access.", email };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
