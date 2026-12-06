"use server";

import { z } from "zod";
import { contactSchema, type ContactFields, type ContactState } from "@/lib/contact";
import { createClient } from "@/lib/supabase/server";

// Bots usually fill every field and submit instantly; people take a few seconds.
const MIN_FILL_MS = 3000;

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  } satisfies Record<ContactFields, string>;

  // Spam checks: hidden honeypot field must be empty, and the form must not be submitted too fast.
  const honeypot = String(formData.get("company") ?? "");
  const startedAt = Number(formData.get("started_at") ?? 0);
  // started_at is set once the page's JavaScript runs; if it is missing (very early submit), rely on the honeypot alone.
  if (honeypot || (startedAt > 0 && Date.now() - startedAt < MIN_FILL_MS)) {
    // Pretend it worked so bots get no signal.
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
  const { error } = await supabase.from("inquiries").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone ?? null,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  if (error) {
    console.error("Contact form: insert failed", error);
    return { status: "error", message: "We could not send your message right now. Please WhatsApp or email us instead.", values };
  }

  // TODO (Phase 2, email alerts): notify the team by email with Resend.
  return { status: "success" };
}
