"use server";

import { z } from "zod";
import { eligibilitySchema, reviewNotes, type EligibilityResult } from "@/lib/eligibility";
import { headers } from "next/headers";
import { logSecurityEvent } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

const MIN_FILL_MS = 10_000; // six steps take people well over 10 seconds

export async function submitEligibility(
  answers: unknown,
  meta: { company?: string; startedAt?: number },
): Promise<EligibilityResult> {
  // Spam checks: honeypot must be empty, and the quiz must not be finished impossibly fast.
  if (meta.company || (meta.startedAt && Date.now() - meta.startedAt < MIN_FILL_MS)) {
    await logSecurityEvent(await headers(), {
      kind: "spam_blocked",
      blocked: true,
      method: "POST",
      path: "/eligibility",
      detail: meta.company ? "Eligibility check: hidden field filled in" : "Eligibility check: finished too quickly",
    });
    return { status: "success", notes: [] };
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
  });

  if (error) {
    console.error("Eligibility check: insert failed", error);
    return { status: "error", message: "We could not save your answers right now. Please try again, or WhatsApp us." };
  }

  // TODO (Phase 2, email alerts): notify the team by email with Resend.
  return { status: "success", notes: reviewNotes(d) };
}
