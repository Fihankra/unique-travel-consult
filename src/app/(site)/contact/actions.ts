"use server";

import { z } from "zod";
import { contactFields, contactSchema, type ContactFields, type ContactState } from "@/lib/contact";
import { headers } from "next/headers";
import { logSecurityEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

// Bots usually fill every field and submit instantly; people take a few seconds.
const MIN_FILL_MS = 3000;

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = Object.fromEntries(contactFields.map((f) => [f, String(formData.get(f) ?? "")])) as Record<ContactFields, string>;

  // Spam checks: hidden honeypot field must be empty, and the form must not be submitted too fast.
  // Browser autofill can fill the hidden field too, so only drop a message when the field is
  // filled AND it was sent impossibly fast. Real messages are never silently thrown away.
  const honeypot = String(formData.get("hp_contact_x9") ?? "");
  const startedAt = Number(formData.get("started_at") ?? 0);
  if (honeypot && (startedAt === 0 || Date.now() - startedAt < MIN_FILL_MS)) {
    // Pretend it worked so bots get no signal.
    await logSecurityEvent(await headers(), {
      kind: "spam_blocked",
      blocked: true,
      method: "POST",
      path: "/contact",
      detail: "Contact form: hidden field filled in and sent within seconds",
    });
    return { status: "success" };
  }

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    console.error("Contact form: Supabase environment variables are missing");
    return { status: "error", message: "We could not send your message right now. Please WhatsApp or email us instead.", values };
  }

  const supabase = await createClient();
  const d = parsed.data;
  const { error } = await supabase.from("inquiries").insert({
    name: d.name,
    email: d.email,
    phone: d.phone ?? null,
    subject: d.subject,
    current_location: d.current_location ?? null,
    destination: d.destination ?? null,
    study_level: d.study_level ?? null,
    program: d.program ?? null,
    university: d.university ?? null,
    funding: d.funding ?? null,
    message: d.message,
  });

  if (error) {
    console.error("Contact form: insert failed", error);
    return { status: "error", message: "We could not send your message right now. Please WhatsApp or email us instead.", values };
  }

  // TODO (Phase 2, email alerts): notify the team by email with Resend.
  return { status: "success" };
}
