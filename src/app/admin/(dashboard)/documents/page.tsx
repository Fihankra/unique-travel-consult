import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { Modal } from "@/components/admin/modal";
import { SubmitButton } from "@/components/admin/submit-button";
import { inputClass, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteTemplate, moveTemplate, saveTemplate } from "../students/actions";

export const metadata: Metadata = { title: "Document checklist" };

type Template = { id: string; label: string; description: string | null; required: boolean; active: boolean };

const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark";
const iconBtn = "grid h-8 w-8 place-items-center rounded-lg text-body hover:bg-surface hover:text-ink disabled:opacity-30";
const field = `${inputClass} w-full min-w-0`;

export default function DocumentsPage() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
      <Templates />
    </Suspense>
  );
}

async function Templates() {
  await requireAdmin("/admin/documents");
  const supabase = await createClient();
  const { data } = await supabase.from("document_templates").select("id, label, description, required, active").order("sort");
  const list = (data ?? []) as Template[];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Document checklist</h1>
          <p className="mt-1 max-w-2xl text-sm">
            What new students are asked to upload when they&apos;re approved. Changes apply to students approved from now on; you can also add or remove items for one
            student on their page.
          </p>
        </div>
        <Modal
          title="Add a document"
          triggerClassName={primary}
          trigger={
            <>
              <Plus className="h-4 w-4" /> Add document
            </>
          }
        >
          <TemplateForm />
        </Modal>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-white">
        <ul className="divide-y divide-line">
          {list.map((t, i) => (
            <li key={t.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap ${t.active ? "" : "bg-surface/60"}`}>
              <div className="flex shrink-0 flex-col">
                <ActionForm action={moveTemplate}>
                  <input type="hidden" name="templateId" value={t.id} />
                  <input type="hidden" name="dir" value="up" />
                  <SubmitButton className={iconBtn} disabled={i === 0} aria-label={`Move ${t.label} up`}>
                    <ArrowUp className="h-4 w-4" />
                  </SubmitButton>
                </ActionForm>
                <ActionForm action={moveTemplate}>
                  <input type="hidden" name="templateId" value={t.id} />
                  <input type="hidden" name="dir" value="down" />
                  <SubmitButton className={iconBtn} disabled={i === list.length - 1} aria-label={`Move ${t.label} down`}>
                    <ArrowDown className="h-4 w-4" />
                  </SubmitButton>
                </ActionForm>
              </div>
              <div className="min-w-0 flex-1">
                <p className={`font-semibold ${t.active ? "text-ink" : "text-body"}`}>{t.label}</p>
                {t.description && <p className="text-sm">{t.description}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!t.active ? <StatusBadge tone="muted">Not used</StatusBadge> : t.required ? <StatusBadge tone="new">Required</StatusBadge> : <StatusBadge tone="muted">Optional</StatusBadge>}
                <Modal
                  title={`Edit ${t.label}`}
                  triggerLabel={`Edit ${t.label}`}
                  triggerClassName={iconBtn}
                  trigger={<Pencil className="h-4 w-4" />}
                >
                  <TemplateForm template={t} />
                </Modal>
                <ActionForm action={deleteTemplate} confirm={`Remove “${t.label}” from the default checklist?`}>
                  <input type="hidden" name="templateId" value={t.id} />
                  <SubmitButton className={`${iconBtn} hover:text-red-700`} aria-label={`Remove ${t.label}`}>
                    <Trash2 className="h-4 w-4" />
                  </SubmitButton>
                </ActionForm>
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="px-4 py-10 text-center text-sm">No documents yet. Add the first one.</li>}
        </ul>
      </div>
    </div>
  );
}

function TemplateForm({ template }: { template?: Template }) {
  return (
    <ActionForm action={saveTemplate} closeOnSuccess className="grid gap-4">
      {template && <input type="hidden" name="templateId" value={template.id} />}
      <label className="grid gap-1 text-sm font-semibold text-ink">
        Document
        <input name="label" required maxLength={80} defaultValue={template?.label} placeholder="e.g. Birth certificate" className={field} />
      </label>
      <label className="grid gap-1 text-sm font-semibold text-ink">
        Instructions for the student <span className="font-normal text-body">(optional)</span>
        <textarea name="description" rows={2} maxLength={300} defaultValue={template?.description ?? ""} className={field} />
      </label>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="required" defaultChecked={template?.required ?? true} className="h-4 w-4 accent-[#012562]" /> Required
      </label>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="hidden" name="active" value="off" />
        <input type="checkbox" name="active" value="on" defaultChecked={template?.active ?? true} className="h-4 w-4 accent-[#012562]" /> Ask new students for this
      </label>
      <div className="flex justify-end">
        <SubmitButton className={primary}>{template ? "Save changes" : "Add document"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
