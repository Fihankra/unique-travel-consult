import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircle2, FileText, Trash2 } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { StatusBadge } from "@/components/admin/ui";
import { UploadButton } from "@/components/portal/upload-button";
import { formatDateTime } from "@/lib/labels";
import { formatBytes, requestStatuses, type RequestStatus } from "@/lib/portal";
import { requireStudent } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";
import { removeUpload } from "../actions";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Your documents</h1>
        <p className="mt-1 max-w-2xl text-sm">
          Upload clear scans or photos as PDF, JPG or PNG (up to 10 MB each). You can add more than one file per item, for example every page of a transcript.
          Your consultant checks each one.
        </p>
      </div>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading your checklist…</p>}>
        <Checklist />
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
  documents: { id: string; file_name: string | null; file_path: string; file_size: number | null; uploaded_at: string }[];
};

const order: Record<RequestStatus, number> = { rejected: 0, pending: 1, submitted: 2, approved: 3 };

async function Checklist() {
  const student = await requireStudent("/portal/documents");
  const supabase = await createClient();
  const { data } = await supabase
    .from("document_requests")
    .select("id, label, description, required, status, review_note, documents(id, file_name, file_path, file_size, uploaded_at)")
    .eq("application_id", student.application.id)
    .order("sort")
    .order("uploaded_at", { referencedTable: "documents", ascending: true });
  const requests = ((data ?? []) as unknown as Req[]).sort((a, b) => order[a.status] - order[b.status] || Number(b.required) - Number(a.required));
  const paths = requests.flatMap((r) => r.documents.map((d) => d.file_path));
  const { data: signed } = paths.length ? await supabase.storage.from("documents").createSignedUrls(paths, 60 * 30) : { data: [] };
  const urlFor = (p: string) => signed?.find((s) => s.path === p)?.signedUrl ?? undefined;

  if (requests.length === 0) return <p className="rounded-card border border-dashed border-line bg-white px-6 py-14 text-center text-sm">Your consultant hasn&apos;t asked for any documents yet.</p>;

  return (
    <ul className="grid gap-4">
      {requests.map((r) => {
        const st = requestStatuses[r.status];
        const locked = r.status === "approved";
        return (
          <li key={r.id} className={`rounded-card border bg-white p-5 ${r.status === "rejected" ? "border-red-300" : "border-line"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  {locked && <CheckCircle2 className="h-5 w-5 text-green-700" />} {r.label}
                  {!r.required && <span className="text-xs font-medium text-body">Optional</span>}
                </h2>
                {r.description && <p className="mt-0.5 text-sm">{r.description}</p>}
              </div>
              <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
            </div>

            {r.status === "rejected" && r.review_note && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
                <span className="font-semibold">From your consultant:</span> {r.review_note}
              </p>
            )}

            {r.documents.length > 0 && (
              <ul className="mt-3 grid gap-2">
                {r.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-surface px-3 py-2 text-sm">
                    <FileText className="h-4 w-4 shrink-0 text-brand-dark" />
                    <a href={urlFor(d.file_path)} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium text-ink underline decoration-brand underline-offset-4">
                      {d.file_name ?? "Document"}
                    </a>
                    <span className="text-xs">
                      {formatBytes(d.file_size)} · {formatDateTime(d.uploaded_at)}
                    </span>
                    {!locked && (
                      <ActionForm action={removeUpload} confirm={`Remove ${d.file_name ?? "this file"}?`}>
                        <input type="hidden" name="documentId" value={d.id} />
                        <SubmitButton className="grid h-7 w-7 place-items-center rounded-md text-body hover:bg-white hover:text-red-700" aria-label={`Remove ${d.file_name ?? "file"}`}>
                          <Trash2 className="h-4 w-4" />
                        </SubmitButton>
                      </ActionForm>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {!locked && (
              <div className="mt-4">
                <UploadButton userId={student.id} applicationId={student.application.id} requestId={r.id} label={r.label} again={r.documents.length > 0 && r.status !== "rejected"} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
