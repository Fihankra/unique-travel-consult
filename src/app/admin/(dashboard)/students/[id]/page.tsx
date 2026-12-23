import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Check, FileText, KeyRound, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { Modal } from "@/components/admin/modal";
import { ContactButtons, NotesPanel } from "@/components/admin/record-tools";
import { SubmitButton } from "@/components/admin/submit-button";
import { Field, inputClass, Panel, StatusBadge } from "@/components/admin/ui";
import { MessageThread, type ThreadMessage } from "@/components/message-thread";
import { StageTracker } from "@/components/stage-tracker";
import { notesFor, staffName } from "@/lib/admin-data";
import { can, requirePermission } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { flagFor, formatDateTime, label, options } from "@/lib/labels";
import { formatBytes, requestStatuses, stageLabel, stages, stageTone, type RequestStatus } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { addRequest, messageStudent, removeRequest, reviewRequest, sendLoginLink, setConsultant, setStage } from "../actions";

export const metadata: Metadata = { title: "Student" };

const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";
const ghost = "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink/40";
const field = `${inputClass} w-full min-w-0`;

export default function StudentPage(props: PageProps<"/admin/students/[id]">) {
  return (
    <div className="grid gap-6">
      <Link href="/admin/students" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand-dark">
        <ArrowLeft className="h-4 w-4" /> All students
      </Link>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
        <Student params={props.params} />
      </Suspense>
    </div>
  );
}

type Req = {
  id: string;
  label: string;
  description: string | null;
  required: boolean;
  status: RequestStatus;
  review_note: string | null;
  reviewed_at: string | null;
  documents: { id: string; file_name: string | null; file_path: string; file_size: number | null; uploaded_at: string }[];
};

async function Student({ params }: { params: PageProps<"/admin/students/[id]">["params"] }) {
  const { id } = await params;
  const staff = await requirePermission("students.view", `/admin/students/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const canEdit = can(staff, "students.manage");

  const supabase = await createClient();
  const [{ data: a }, { data: reqs }, { data: messages }, { data: team }, notes] = await Promise.all([
    supabase
      .from("applications")
      .select("*, consultant:profiles!applications_consultant_id_fkey(id, first_name, surname, email), approver:profiles!applications_approved_by_fkey(first_name, surname, email)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("document_requests")
      .select("id, label, description, required, status, review_note, reviewed_at, documents(id, file_name, file_path, file_size, uploaded_at)")
      .eq("application_id", id)
      .order("sort")
      .order("uploaded_at", { referencedTable: "documents", ascending: false }),
    supabase.from("application_messages").select("id, body, created_at, from_staff, sender_name").eq("application_id", id).order("created_at"),
    canEdit ? supabase.from("profiles").select("id, first_name, surname, email").not("staff_role_id", "is", null).order("first_name") : Promise.resolve({ data: null }),
    notesFor("student", id),
  ]);
  if (!a) notFound();
  await supabase.rpc("mark_messages_read", { p_application: id });

  const requests = (reqs ?? []) as unknown as Req[];
  const paths = requests.flatMap((r) => r.documents.map((d) => d.file_path));
  const { data: signed } = paths.length ? await supabase.storage.from("documents").createSignedUrls(paths, 60 * 30) : { data: [] };
  const urlFor = (path: string) => signed?.find((s) => s.path === path)?.signedUrl ?? undefined;

  const name = [a.first_name, a.surname].filter(Boolean).join(" ") || a.email || "Student";
  const required = requests.filter((r) => r.required);
  const approvedCount = required.filter((r) => r.status === "approved").length;
  const toReview = requests.filter((r) => r.status === "submitted").length;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold">{name}</h1>
            <StatusBadge tone={stageTone(a.status)}>{stageLabel(a.status)}</StatusBadge>
          </div>
          <p className="mt-1 text-sm">
            Approved {a.approved_at ? formatDateTime(a.approved_at) : ""}
            {a.approver ? ` by ${staffName(a.approver)}` : ""}
            {a.eligibility_check_id && (
              <>
                {" · "}
                <Link href={`/admin/leads/${a.eligibility_check_id}`} className="font-semibold text-ink underline decoration-brand underline-offset-4">
                  Original eligibility check
                </Link>
              </>
            )}
          </p>
        </div>
        {a.email && <ContactButtons name={name} email={a.email} phone={a.phone} whatsapp={a.whatsapp} subject="study abroad application" />}
      </div>

      <Panel title="Progress">
        <StageTracker status={a.status} audience="staff" />
        {canEdit && (
          <ActionForm action={setStage} resetOnSuccess className="mt-6 grid gap-3 border-t border-line pt-5 sm:grid-cols-[14rem_1fr_auto] sm:items-start">
            <input type="hidden" name="applicationId" value={a.id} />
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Move to
              <select name="status" defaultValue={a.status === "draft" ? "documents_needed" : a.status === "submitted" ? "under_review" : a.status} className={field}>
                {stages.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
                <option value="withdrawn">Withdrawn</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Note to the student <span className="font-normal text-body">(optional, sent as a message)</span>
              <textarea name="note" rows={1} maxLength={2000} placeholder="e.g. Great news, your application to York St John has been submitted." className={`${field} min-h-[38px]`} />
            </label>
            <SubmitButton className={`${primary} sm:mt-6`}>Update</SubmitButton>
          </ActionForm>
        )}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="grid content-start gap-6">
          <Panel
            title="Documents"
            action={
              canEdit ? (
                <Modal
                  title="Ask for another document"
                  description={`Adds an item to ${name.split(" ")[0]}'s checklist.`}
                  triggerClassName={ghost}
                  trigger={
                    <>
                      <Plus className="h-3.5 w-3.5" /> Add document
                    </>
                  }
                >
                  <ActionForm action={addRequest} closeOnSuccess className="grid gap-4">
                    <input type="hidden" name="applicationId" value={a.id} />
                    <label className="grid gap-1 text-sm font-semibold text-ink">
                      Document
                      <input name="label" required maxLength={80} placeholder="e.g. Bank statement" className={field} />
                    </label>
                    <label className="grid gap-1 text-sm font-semibold text-ink">
                      Instructions <span className="font-normal text-body">(optional)</span>
                      <input name="description" maxLength={300} placeholder="e.g. Last 6 months, stamped by the bank" className={field} />
                    </label>
                    <label className="flex items-center gap-2 text-sm text-ink">
                      <input type="checkbox" name="required" defaultChecked className="h-4 w-4 accent-[#012562]" /> Required
                    </label>
                    <div className="flex justify-end">
                      <SubmitButton className={primary}>Add to checklist</SubmitButton>
                    </div>
                  </ActionForm>
                </Modal>
              ) : undefined
            }
          >
            <p className="-mt-2 mb-4 text-sm">
              <span className="font-semibold text-ink">
                {approvedCount} of {required.length}
              </span>{" "}
              required documents approved{toReview > 0 && <span className="font-semibold text-blue-800"> · {toReview} waiting for your review</span>}
            </p>
            {requests.length === 0 ? (
              <p className="text-sm">No documents on the checklist.</p>
            ) : (
              <ul className="-mx-5 -mb-5 divide-y divide-line border-t border-line">
                {requests.map((r) => {
                  const st = requestStatuses[r.status];
                  return (
                    <li key={r.id} className={`px-5 py-4 ${r.status === "submitted" ? "bg-blue-50/40" : ""}`}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">
                            {r.label}
                            {!r.required && <span className="ml-2 text-xs font-normal text-body">Optional</span>}
                          </p>
                          {r.description && <p className="text-xs">{r.description}</p>}
                        </div>
                        <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      </div>

                      {r.documents.length > 0 && (
                        <ul className="mt-2 grid gap-1.5">
                          {r.documents.map((d) => (
                            <li key={d.id} className="flex items-center gap-2 text-sm">
                              <FileText className="h-4 w-4 shrink-0 text-brand-dark" />
                              {urlFor(d.file_path) ? (
                                <a href={urlFor(d.file_path)} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-ink underline decoration-brand underline-offset-4">
                                  {d.file_name ?? "Document"}
                                </a>
                              ) : (
                                <span className="truncate">{d.file_name ?? "Document"}</span>
                              )}
                              <span className="shrink-0 text-xs">
                                {formatBytes(d.file_size)} · {formatDateTime(d.uploaded_at)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {r.status === "rejected" && r.review_note && (
                        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
                          <span className="font-semibold">Asked for a new upload:</span> {r.review_note}
                        </p>
                      )}

                      {canEdit && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {r.documents.length > 0 && r.status !== "approved" && (
                            <ActionForm action={reviewRequest}>
                              <input type="hidden" name="requestId" value={r.id} />
                              <input type="hidden" name="decision" value="approved" />
                              <SubmitButton className="inline-flex items-center gap-1.5 rounded-full bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800">
                                <Check className="h-3.5 w-3.5" /> Approve
                              </SubmitButton>
                            </ActionForm>
                          )}
                          {r.status !== "rejected" && (
                            <Modal
                              title={`Ask for a new ${r.label.toLowerCase()}`}
                              description="The student sees your note on their checklist and can upload again."
                              triggerClassName={ghost}
                              trigger={
                                <>
                                  <X className="h-3.5 w-3.5" /> {r.documents.length ? "Ask for a new upload" : "Add a note"}
                                </>
                              }
                            >
                              <ActionForm action={reviewRequest} closeOnSuccess className="grid gap-4">
                                <input type="hidden" name="requestId" value={r.id} />
                                <input type="hidden" name="decision" value="rejected" />
                                <label className="grid gap-1 text-sm font-semibold text-ink">
                                  What should they fix?
                                  <textarea name="note" required rows={3} maxLength={500} placeholder="e.g. The scan is blurry. Please upload a clearer copy showing all four corners." className={field} />
                                </label>
                                <div className="flex justify-end">
                                  <SubmitButton className={primary}>Send to student</SubmitButton>
                                </div>
                              </ActionForm>
                            </Modal>
                          )}
                          {(r.status === "approved" || r.status === "rejected") && (
                            <ActionForm action={reviewRequest}>
                              <input type="hidden" name="requestId" value={r.id} />
                              <input type="hidden" name="decision" value={r.documents.length ? "submitted" : "pending"} />
                              <SubmitButton className={ghost}>
                                <RotateCcw className="h-3.5 w-3.5" /> {r.status === "approved" ? "Undo approval" : "Undo"}
                              </SubmitButton>
                            </ActionForm>
                          )}
                          <ActionForm action={removeRequest} confirm={`Remove “${r.label}” from the checklist${r.documents.length ? " and delete its files" : ""}?`} className="ml-auto">
                            <input type="hidden" name="requestId" value={r.id} />
                            <SubmitButton className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50" aria-label={`Remove ${r.label}`}>
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </SubmitButton>
                          </ActionForm>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Study plans">
            <dl className="grid gap-2.5">
              <Field label="Destination">{a.destination ? `${flagFor(a.destination)} ${label(options.destinationOptions, a.destination)}` : "Open to suggestions"}</Field>
              <Field label="Level">{label(options.studyLevels, a.study_level)}</Field>
              <Field label="Subjects">{a.course}</Field>
              <Field label="Intake">{label(options.intakes, a.preferred_intake)}</Field>
              <Field label="Budget per year">{label(options.budgets, a.budget)}</Field>
              <Field label="Qualification">{label(options.qualifications, a.highest_qualification)}</Field>
              <Field label="English test">{[label(options.englishTests, a.english_test), a.english_score].filter(Boolean).join(" · ")}</Field>
            </dl>
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Messages">
            <MessageThread messages={(messages ?? []) as ThreadMessage[]} side="staff" empty={`No messages yet. Say hello to ${name.split(" ")[0]}.`} />
            {canEdit && (
              <ActionForm action={messageStudent} resetOnSuccess className="mt-3 grid gap-2">
                <input type="hidden" name="applicationId" value={a.id} />
                <textarea name="body" required rows={3} maxLength={4000} placeholder={`Write to ${name.split(" ")[0]}…`} aria-label="Message" className={field} />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs">{emailConfigured() ? "They also get an email." : "They see it next time they open the portal."}</span>
                  <SubmitButton className={primary}>Send</SubmitButton>
                </div>
              </ActionForm>
            )}
          </Panel>

          <Panel title="Consultant">
            {canEdit ? (
              <ActionForm action={setConsultant} className="flex flex-wrap gap-2">
                <input type="hidden" name="applicationId" value={a.id} />
                <select name="consultantId" defaultValue={a.consultant?.id ?? ""} aria-label="Consultant" className={`${field} flex-1`}>
                  {!a.consultant && <option value="">Choose…</option>}
                  {(team ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {[t.first_name, t.surname].filter(Boolean).join(" ") || t.email}
                    </option>
                  ))}
                </select>
                <SubmitButton className={primary}>Save</SubmitButton>
              </ActionForm>
            ) : (
              <p className="text-sm text-ink">{staffName(a.consultant) ?? "Not set"}</p>
            )}
          </Panel>

          {canEdit && (
            <Panel title="Portal access">
              <p className="text-sm">
                If {name.split(" ")[0]}&apos;s first link expired or they forgot their password, send a new one-time sign-in link.
              </p>
              <ActionForm action={sendLoginLink} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="applicationId" value={a.id} />
                <SubmitButton className={ghost.replace("text-xs", "text-sm")}>
                  <KeyRound className="h-4 w-4" /> {emailConfigured() ? "Email and WhatsApp a new sign-in link" : "New sign-in link for WhatsApp"}
                </SubmitButton>
              </ActionForm>
            </Panel>
          )}

          <NotesPanel kind="student" id={a.id} notes={notes} canEdit={canEdit} />
        </div>
      </div>
    </>
  );
}
