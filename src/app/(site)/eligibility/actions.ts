"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { eligibilitySchema, reviewNotes, type EligibilityResult } from "@/lib/eligibility";
import { headers } from "next/headers";
import { clientIp } from "@/lib/request-info";
import { logSecurityEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";
import { serviceRpcJson } from "@/lib/supabase/service";

// Bots fill the hidden field and submit within seconds. Browser autofill can also fill a hidden
// field, so a filled field alone isn't enough: only drop it when it was also impossibly fast.
const MIN_FILL_MS = 10_000;

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

export async function submitEligibility(
  answers: unknown,
  meta: { trap?: string; startedAt?: number },
): Promise<EligibilityResult> {
  const h = await headers();
  const tooFast = !!meta.startedAt && Date.now() - meta.startedAt < MIN_FILL_MS;
  if (meta.trap && tooFast) {
    await logSecurityEvent(h, { kind: "spam_blocked", blocked: true, method: "POST", path: "/eligibility", detail: "Eligibility check: hidden field filled in and sent within seconds" });
    return { status: "success", notes: [] }; // no signal for bots
  }

  const parsed = eligibilitySchema.safeParse(answers);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Some answers are missing. Please check the highlighted questions.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const d = parsed.data;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    console.error("Eligibility check: Supabase environment variables are missing");
    return { status: "error", message: "We could not save your answers right now. Please WhatsApp us instead." };
  }

  // One check per person: same email, phone or WhatsApp number means they've already applied.
  const dup = await serviceRpcJson<{ reason: "email" | "phone"; at: string }>("eligibility_duplicate", {
    p_email: d.email,
    p_phone: d.phone,
    p_whatsapp: d.whatsapp || null,
  });
  if (dup) {
    await logSecurityEvent(h, {
      kind: "duplicate_blocked",
      blocked: true,
      method: "POST",
      path: "/eligibility",
      detail: `Repeat eligibility check (same ${dup.reason}) from ${d.email}`,
    });
    return { status: "duplicate", message: duplicateMessage(dup.reason, dup.at) };
  }

  const ip = clientIp(h);
  const salt = process.env.ANALYTICS_SALT ?? process.env.SUPABASE_SECRET_KEY ?? "";
  const ipHash = ip ? createHash("sha256").update(`${salt}|eligibility|${ip}`).digest("hex").slice(0, 32) : null;

  const supabase = await createClient();
  const { error } = await supabase.from("eligibility_checks").insert({
    age_range: d.age_range,
    applying_from: d.applying_from,
    highest_qualification: d.highest_qualification,
    grade: d.grade,
    study_gap: d.study_gap,
    english_test: d.english_test,
    english_score: d.english_test === "none_yet" ? null : d.english_score,
    subject_areas: d.subject_areas,
    study_level: d.study_level,
    destinations: d.open_to_suggestions ? [] : d.destinations, // empty = open to suggestions
    preferred_intake: d.preferred_intake,
    budget: d.budget,
    scholarship: d.scholarship,
    visa_refusal: d.visa_refusal,
    full_name: d.full_name,
    email: d.email,
    phone: d.phone,
    whatsapp: d.whatsapp || null,
    contact_method: d.contact_method,
    contact_times: d.contact_times,
    ip_hash: ipHash,
  });

  if (error) {
    // Two submissions at the same moment (e.g. a double tap on a slow connection).
    if (error.code === "23505") return { status: "duplicate", message: duplicateMessage("email", new Date().toISOString()) };
    console.error("Eligibility check: insert failed", error);
    return { status: "error", message: "We could not save your answers right now. Please try again, or WhatsApp us." };
  }

  // TODO (Phase 2, email alerts): notify the team by email with Resend.
  return { status: "success", notes: reviewNotes(d) };
}

function duplicateMessage(reason: "email" | "phone", at: string) {
  const what = reason === "email" ? "this email address" : "this phone number";
  return `You've already sent us an eligibility check with ${what} (on ${fmtDate(at)}), so we haven't saved a second one. Our team will be in touch. If you need to change your answers, message us on WhatsApp and we'll update them for you.`;
}
