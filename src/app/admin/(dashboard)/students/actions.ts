"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/admin/action-form";
import { assertPermission, requireAdmin } from "@/lib/auth";
import { emailConfigured, emails, sendEmail } from "@/lib/email";
import { label, options } from "@/lib/labels";
import { signInLink, siteOrigin } from "@/lib/links";
import { stages } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { generateAuthLink } from "@/lib/supabase/service";

const uuid = z.uuid();
const done = (ok: string, extra: Partial<FormState> = {}): FormState => {
  refresh();
  return { ok, at: Date.now(), ...extra };
};
const fail = (error: string): FormState => ({ error, at: Date.now() });
// A wa.me link that opens WhatsApp with the sign-in message ready to send. Without a usable
// number (it needs the country code), WhatsApp opens and staff pick the contact.
function whatsappInvite(number: string | null | undefined, text: string) {
  const digits = (number ?? "").trim().startsWith("+") || (number ?? "").trim().startsWith("00") ? (number ?? "").replace(/\D/g, "").replace(/^00/, "") : "";
  return `https://wa.me/${digits.length >= 10 ? digits : ""}?text=${encodeURIComponent(text)}`;
}

const staffName = (p: { first_name: string | null; surname: string | null } | null | undefined) =>
  p ? [p.first_name, p.surname].filter(Boolean).join(" ") : null;

// ---------------------------------------------------------------------------
// Approve a lead into the student portal
// ---------------------------------------------------------------------------
export async function approveLead(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await assertPermission("students.manage");
  const leadId = uuid.safeParse(formData.get("leadId"));
  const consultantId = uuid.safeParse(formData.get("consultantId"));
  if (!leadId.success || !consultantId.success) return fail("Choose a consultant.");

  const supabase = await createClient();
  const [{ data: lead }, { data: consultant }, { data: existingApp }] = await Promise.all([
    supabase.from("eligibility_checks").select("*").eq("id", leadId.data).maybeSingle(),
    supabase.from("profiles").select("id, first_name, surname, staff_role_id").eq("id", consultantId.data).maybeSingle(),
    supabase.from("applications").select("id").eq("eligibility_check_id", leadId.data).maybeSingle(),
  ]);
  if (!lead) return fail("This lead no longer exists.");
  if (existingApp) return fail("This student is already in the portal.");
  if (!consultant?.staff_role_id) return fail("That consultant is no longer on the team.");

  const email = String(lead.email).trim().toLowerCase();
  const [firstName, ...rest] = String(lead.full_name).trim().split(/\s+/);
  const surname = rest.join(" ") || null;

  // New student: invite. Existing account (e.g. an earlier enquiry): sign-in link instead.
  let link = await generateAuthLink("invite", email, { first_name: firstName, surname });
  let userId = link.userId;
  if (link.exists) {
    const { data: profile } = await supabase.from("profiles").select("id, staff_role_id").eq("email", email).maybeSingle();
    if (!profile) return fail("An account with this email exists but could not be found. Please try again.");
    if (profile.staff_role_id) return fail("This email belongs to someone on the team, so it can't be used for a student.");
    const { data: other } = await supabase.from("applications").select("id").eq("applicant_id", profile.id).maybeSingle();
    if (other) return fail("This person already has a student portal from another lead.");
    userId = profile.id;
    link = await generateAuthLink("recovery", email);
  }
  if (link.error || !userId || !link.tokenHash) return fail(link.error ?? "The student account could not be created. Please try again.");

  const { data: app, error } = await supabase
    .from("applications")
    .insert({
      applicant_id: userId,
      eligibility_check_id: lead.id,
      status: "documents_needed",
      consultant_id: consultant.id,
      approved_at: new Date().toISOString(),
      approved_by: staff.id,
      first_name: firstName,
      surname,
      email,
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      destination: lead.destinations?.[0] ?? null,
      study_level: lead.study_level,
      course: (lead.subject_areas ?? []).map((s: string) => label(options.subjectAreas, s)).join(", ") || null,
      preferred_intake: lead.preferred_intake,
      budget: lead.budget,
      highest_qualification: lead.highest_qualification,
      english_test: lead.english_test,
      english_score: lead.english_score,
    })
    .select("id")
    .single();
  if (error || !app) {
    console.error(error);
    return fail("The student's portal could not be set up. Please try again.");
  }

  const { data: templates } = await supabase.from("document_templates").select("label, description, required, sort").eq("active", true).order("sort");
  if (templates?.length) {
    await supabase.from("document_requests").insert(templates.map((t) => ({ ...t, application_id: app.id })));
  }
  await supabase
    .from("eligibility_checks")
    .update({ status: "converted", profile_id: userId, ...(lead.assigned_to ? {} : { assigned_to: consultant.id }) })
    .eq("id", lead.id);

  const url = await signInLink(link.tokenHash, link.verifyType ?? "invite");
  const sent = await sendEmail({ to: email, ...emails.portalInvite(firstName, url, staffName(consultant)) });
  const whatsapp = whatsappInvite(
    lead.whatsapp || lead.phone,
    `Hello ${firstName}, good news from Unique Travel Consult: you've been approved and your student portal is ready. Tap this link to set your password and sign in (it works once): ${url}`,
  );
  return done(
    sent
      ? `${firstName} is approved and we've emailed them a link to set up their portal. You can also send it on WhatsApp.`
      : `${firstName} is approved. Email isn't set up yet, so send them this link on WhatsApp or copy it. It works once and expires soon.`,
    { link: url, whatsapp },
  );
}

// A fresh one-time sign-in link, for when the first one expired or a student forgot their password.
export async function sendLoginLink(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertPermission("students.manage");
  const appId = uuid.safeParse(formData.get("applicationId"));
  if (!appId.success) return fail("Something went wrong. Please reload the page.");
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("id, first_name, phone, whatsapp, applicant:profiles!applications_applicant_id_fkey(email, first_name)").eq("id", appId.data).maybeSingle();
  const student = app?.applicant as unknown as { email: string | null; first_name: string | null } | null;
  if (!app || !student?.email) return fail("This student has no email address.");

  const link = await generateAuthLink("recovery", student.email);
  if (link.error || !link.tokenHash) return fail(link.error ?? "The link could not be created.");
  const url = await signInLink(link.tokenHash, link.verifyType ?? "recovery");
  const name = student.first_name || app.first_name || "there";
  const sent = await sendEmail({ to: student.email, ...emails.loginLink(name, url) });
  const whatsapp = whatsappInvite(app.whatsapp || app.phone, `Hello ${name}, here is your new sign-in link for your Unique Travel Consult student portal (it works once): ${url}`);
  return {
    ok: sent ? `We've emailed ${name} a new sign-in link. You can also send it on WhatsApp.` : "Send this link to the student on WhatsApp or copy it. It works once and expires soon.",
    link: url,
    whatsapp,
    at: Date.now(),
  };
}

// ---------------------------------------------------------------------------
// Progress and consultant
// ---------------------------------------------------------------------------
const stageValues: string[] = [...stages.map((s) => s.value), "withdrawn"];

export async function setStage(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertPermission("students.manage");
  const parsed = z
    .object({ applicationId: uuid, status: z.string().refine((v) => stageValues.includes(v)), note: z.string().trim().max(2000).optional() })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Choose a stage.");
  const supabase = await createClient();
  const { error } = await supabase.from("applications").update({ status: parsed.data.status }).eq("id", parsed.data.applicationId);
  if (error) {
    console.error(error);
    return fail("The stage could not be changed. Please try again.");
  }
  if (parsed.data.note) {
    await supabase.from("application_messages").insert({ application_id: parsed.data.applicationId, body: parsed.data.note });
  }
  return done(parsed.data.note ? "Progress updated and your note was sent to the student." : "Progress updated.");
}

export async function setConsultant(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertPermission("students.manage");
  const parsed = z.object({ applicationId: uuid, consultantId: uuid }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Choose a consultant.");
  const supabase = await createClient();
  const { error } = await supabase.from("applications").update({ consultant_id: parsed.data.consultantId }).eq("id", parsed.data.applicationId);
  if (error) return fail("The consultant could not be changed. Please try again.");
  return done("Consultant updated.");
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------
export async function reviewRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await assertPermission("students.manage");
  const parsed = z
    .object({ requestId: uuid, decision: z.enum(["approved", "rejected", "pending", "submitted"]), note: z.string().trim().max(500).optional() })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Something went wrong. Please reload the page.");
  if (parsed.data.decision === "rejected" && !parsed.data.note) return fail("Tell the student what to fix.");
  const reviewed = parsed.data.decision === "approved" || parsed.data.decision === "rejected";
  const supabase = await createClient();
  const { error } = await supabase
    .from("document_requests")
    .update({
      status: parsed.data.decision,
      review_note: parsed.data.decision === "rejected" ? parsed.data.note : null,
      reviewed_by: reviewed ? staff.id : null,
      reviewed_at: reviewed ? new Date().toISOString() : null,
    })
    .eq("id", parsed.data.requestId);
  if (error) return fail("The review could not be saved. Please try again.");
  return done(parsed.data.decision === "approved" ? "Document approved." : parsed.data.decision === "rejected" ? "The student has been asked for a new upload." : "Review undone.");
}

const requestSchema = z.object({
  applicationId: uuid,
  label: z.string().trim().min(1, { error: "Name the document." }).max(80),
  description: z.string().trim().max(300).optional(),
});

export async function addRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertPermission("students.manage");
  const parsed = requestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const supabase = await createClient();
  const { data: last } = await supabase.from("document_requests").select("sort").eq("application_id", parsed.data.applicationId).order("sort", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("document_requests").insert({
    application_id: parsed.data.applicationId,
    label: parsed.data.label,
    description: parsed.data.description || null,
    required: formData.get("required") === "on",
    sort: (last?.sort ?? 0) + 10,
  });
  if (error) return fail("The document could not be added. Please try again.");
  return done(`${parsed.data.label} added to the checklist.`);
}

export async function removeRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertPermission("students.manage");
  const id = uuid.safeParse(formData.get("requestId"));
  if (!id.success) return fail("Something went wrong. Please reload the page.");
  const supabase = await createClient();
  const { data: files } = await supabase.from("documents").select("file_path").eq("request_id", id.data);
  const { error } = await supabase.from("document_requests").delete().eq("id", id.data);
  if (error) return fail("The document could not be removed. Please try again.");
  if (files?.length) await supabase.storage.from("documents").remove(files.map((f) => f.file_path));
  return done("Removed from the checklist.");
}

export async function toggleRequired(_prev: FormState, formData: FormData): Promise<FormState> {
  await assertPermission("students.manage");
  const id = uuid.safeParse(formData.get("requestId"));
  if (!id.success) return fail("Something went wrong. Please reload the page.");
  const supabase = await createClient();
  const { error } = await supabase.from("document_requests").update({ required: formData.get("required") === "true" }).eq("id", id.data);
  if (error) return fail("Could not update. Please try again.");
  return done("Checklist updated.");
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------
export async function messageStudent(_prev: FormState, formData: FormData): Promise<FormState> {
  const staff = await assertPermission("students.manage");
  const parsed = z.object({ applicationId: uuid, body: z.string().trim().min(1, { error: "Write a message." }).max(4000) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Write a message.");
  const supabase = await createClient();
  const { error } = await supabase.from("application_messages").insert({ application_id: parsed.data.applicationId, body: parsed.data.body });
  if (error) return fail("The message could not be sent. Please try again.");
  await supabase.rpc("mark_messages_read", { p_application: parsed.data.applicationId });

  if (emailConfigured()) {
    const { data: app } = await supabase.from("applications").select("first_name, applicant:profiles!applications_applicant_id_fkey(email, first_name)").eq("id", parsed.data.applicationId).maybeSingle();
    const student = app?.applicant as unknown as { email: string | null; first_name: string | null } | null;
    if (student?.email) {
      await sendEmail({ to: student.email, ...emails.newMessage(student.first_name || app?.first_name || "there", staff.name, `${await siteOrigin()}/portal/messages`) });
    }
  }
  refresh();
  return { ok: "Sent.", at: Date.now() };
}

// ---------------------------------------------------------------------------
// Default checklist (admins)
// ---------------------------------------------------------------------------
const templateSchema = z.object({
  templateId: uuid.optional(),
  label: z.string().trim().min(1, { error: "Name the document." }).max(80),
  description: z.string().trim().max(300).optional(),
});

export async function saveTemplate(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = templateSchema.safeParse({ ...Object.fromEntries(formData), templateId: formData.get("templateId") || undefined });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const row = {
    label: parsed.data.label,
    description: parsed.data.description || null,
    required: formData.get("required") === "on",
    active: formData.getAll("active").includes("on"),
  };
  const supabase = await createClient();
  if (parsed.data.templateId) {
    const { error } = await supabase.from("document_templates").update(row).eq("id", parsed.data.templateId);
    if (error) return fail("Could not save. Please try again.");
    return done(`${row.label} saved.`);
  }
  const { data: last } = await supabase.from("document_templates").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("document_templates").insert({ ...row, sort: (last?.sort ?? 0) + 10 });
  if (error) return fail("Could not add. Please try again.");
  return done(`${row.label} added. New students will be asked for it.`);
}

export async function deleteTemplate(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = uuid.safeParse(formData.get("templateId"));
  if (!id.success) return fail("Something went wrong. Please reload the page.");
  const supabase = await createClient();
  const { error } = await supabase.from("document_templates").delete().eq("id", id.data);
  if (error) return fail("Could not remove. Please try again.");
  return done("Removed. Students who already have it keep it on their checklist.");
}

export async function moveTemplate(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = uuid.safeParse(formData.get("templateId"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  if (!id.success) return fail("Something went wrong.");
  const supabase = await createClient();
  const { data: all } = await supabase.from("document_templates").select("id, sort").order("sort");
  const list = all ?? [];
  const i = list.findIndex((t) => t.id === id.data);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return {};
  await Promise.all(
    list.map((t, k) => {
      const pos = k === i ? j : k === j ? i : k;
      return supabase.from("document_templates").update({ sort: (pos + 1) * 10 }).eq("id", t.id);
    }),
  );
  return done("Order updated.");
}
