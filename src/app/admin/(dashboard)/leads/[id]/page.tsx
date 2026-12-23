import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, GraduationCap, Info } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { approveLead } from "../../students/actions";
import { stageLabel, stageTone } from "@/lib/portal";
import { AssigneeForm, ContactButtons, NotesPanel, StatusPicker } from "@/components/admin/record-tools";
import { Field, inputClass, Panel, StatusBadge } from "@/components/admin/ui";
import { notesFor, staffName } from "@/lib/admin-data";
import { can, requirePermission } from "@/lib/auth";
import { reviewNotes } from "@/lib/eligibility";
import { flagFor, formatDateTime, label, labels, leadStatuses, options } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lead" };

export default function LeadPage(props: PageProps<"/admin/leads/[id]">) {
  return (
    <div className="grid gap-6">
      <Link href="/admin/leads" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand-dark">
        <ArrowLeft className="h-4 w-4" /> All leads
      </Link>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
        <Lead params={props.params} />
      </Suspense>
    </div>
  );
}

async function Lead({ params }: { params: PageProps<"/admin/leads/[id]">["params"] }) {
  const { id } = await params;
  const staff = await requirePermission("leads.view", `/admin/leads/${id}`);
  const canEdit = can(staff, "leads.manage");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const canStudents = can(staff, "students.view");
  const canApprove = can(staff, "students.manage");
  const [{ data: d }, notes, { data: app }, { data: team }] = await Promise.all([
    supabase.from("eligibility_checks").select("*, assignee:profiles!eligibility_checks_assigned_to_fkey(first_name, surname, email)").eq("id", id).maybeSingle(),
    notesFor("lead", id),
    canStudents ? supabase.from("applications").select("id, status").eq("eligibility_check_id", id).maybeSingle() : Promise.resolve({ data: null }),
    canApprove ? supabase.from("profiles").select("id, first_name, surname, email").not("staff_role_id", "is", null).order("first_name") : Promise.resolve({ data: null }),
  ]);
  if (!d) notFound();

  const st = leadStatuses.find((s) => s.value === d.status) ?? leadStatuses[0];
  const tips = reviewNotes(d as Parameters<typeof reviewNotes>[0]);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold">{d.full_name}</h1>
            <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
          </div>
          <p className="mt-1 text-sm">Eligibility check received {formatDateTime(d.created_at)}</p>
        </div>
        <ContactButtons name={d.full_name} email={d.email} phone={d.phone} whatsapp={d.whatsapp} subject="Eligibility check" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="grid gap-6">
          <Panel title="Status">
            <div className="grid gap-4">
              <StatusPicker kind="lead" id={d.id} current={d.status} statuses={leadStatuses} canEdit={canEdit} />
              <AssigneeForm kind="lead" id={d.id} assignee={staffName(d.assignee)} isMe={d.assigned_to === staff.id} canEdit={canEdit} />
            </div>
          </Panel>

          {(canStudents || canApprove) && (
            <Panel title="Student portal">
              {app ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm">
                    <GraduationCap className="h-4 w-4 text-brand-dark" /> Approved. {d.full_name.split(" ")[0]} has a student portal.
                    <StatusBadge tone={stageTone(app.status)}>{stageLabel(app.status)}</StatusBadge>
                  </p>
                  <Link href={`/admin/students/${app.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark">
                    Open student <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : canApprove ? (
                <ActionForm action={approveLead} className="grid gap-3">
                  <p className="text-sm">
                    Approve {d.full_name.split(" ")[0]} to give them a portal where they upload documents, follow their progress and message their consultant. They get a link by email
                    and WhatsApp to set their password.
                  </p>
                  <input type="hidden" name="leadId" value={d.id} />
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold text-ink">
                      Consultant
                      <select name="consultantId" defaultValue={d.assigned_to ?? staff.id} className={`${inputClass} w-full`}>
                        {(team ?? []).map((t) => (
                          <option key={t.id} value={t.id}>
                            {[t.first_name, t.surname].filter(Boolean).join(" ") || t.email}
                          </option>
                        ))}
                      </select>
                    </label>
                    <SubmitButton className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-dark">
                      <GraduationCap className="h-4 w-4" /> Approve and invite
                    </SubmitButton>
                  </div>
                </ActionForm>
              ) : (
                <p className="text-sm">Not in the student portal yet.</p>
              )}
            </Panel>
          )}

          <Panel title="Contact">
            <dl className="grid gap-2.5">
              <Field label="Email">
                <a href={`mailto:${d.email}`} className="underline decoration-brand underline-offset-4">
                  {d.email}
                </a>
              </Field>
              <Field label="Phone">{d.phone}</Field>
              <Field label="WhatsApp">{d.whatsapp}</Field>
              <Field label="Prefers">{label(options.contactMethods, d.contact_method)}</Field>
              <Field label="Best times">{labels(options.contactTimes, d.contact_times).join(", ")}</Field>
            </dl>
          </Panel>

          <Panel title="Study plans">
            <dl className="grid gap-2.5">
              <Field label="Countries">
                {d.destinations.length
                  ? d.destinations.map((x: string) => `${flagFor(x)} ${label(options.destinationOptions, x)}`).join(",  ")
                  : "Open to suggestions"}
              </Field>
              <Field label="Level">{label(options.studyLevels, d.study_level)}</Field>
              <Field label="Subjects">{labels(options.subjectAreas, d.subject_areas).join(", ")}</Field>
              <Field label="Intake">{label(options.intakes, d.preferred_intake)}</Field>
            </dl>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Background">
              <dl className="grid gap-2.5">
                <Field label="Age">{label(options.ageRanges, d.age_range)}</Field>
                <Field label="Applying from">{label(options.applyingFrom, d.applying_from)}</Field>
                <Field label="Qualification">{label(options.qualifications, d.highest_qualification)}</Field>
                <Field label="Grade">{label(options.grades, d.grade)}</Field>
                <Field label="Study gap">{label(options.studyGaps, d.study_gap)}</Field>
                <Field label="English test">{label(options.englishTests, d.english_test)}</Field>
                <Field label="English score">{d.english_score}</Field>
              </dl>
            </Panel>
            <Panel title="Money and visa">
              <dl className="grid gap-2.5">
                <Field label="Budget per year">{label(options.budgets, d.budget)}</Field>
                <Field label="Scholarship">{label(options.scholarshipNeeds, d.scholarship)}</Field>
                <Field label="Visa refused before">{label(options.visaRefusals, d.visa_refusal)}</Field>
              </dl>
            </Panel>
          </div>

          {tips.length > 0 && (
            <Panel title="Things to discuss">
              <ul className="grid gap-2">
                {tips.map((t) => (
                  <li key={t} className="flex gap-2.5 text-sm">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" /> {t}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs">The student saw these notes after submitting.</p>
            </Panel>
          )}
        </div>

        <NotesPanel kind="lead" id={d.id} notes={notes} canEdit={canEdit} />
      </div>
    </>
  );
}
