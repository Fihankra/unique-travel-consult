"use client";

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { recordUpload } from "@/app/portal/actions";
import { ACCEPTED_FILES, MAX_FILE_BYTES } from "@/lib/portal";
import { createClient } from "@/lib/supabase/client";

// Uploads one or more files for a checklist item straight to private storage.
export function UploadButton({ userId, applicationId, requestId, label, again = false }: { userId: string; applicationId: string; requestId: string; label: string; again?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const supabase = createClient();
    for (const file of Array.from(files)) {
      if (!ACCEPTED_FILES.includes(file.type)) {
        setError(`${file.name}: upload a PDF, JPG or PNG.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} is larger than 10 MB. Try a smaller scan or a PDF.`);
        continue;
      }
      setBusy(file.name);
      const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80) || "file";
      const path = `${userId}/${applicationId}/${requestId}/${crypto.randomUUID()}-${safe}`;
      const { error: upErr } = await supabase.storage.from("documents").upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) {
        setError(`${file.name} didn't upload. Check your connection and try again.`);
        continue;
      }
      const fd = new FormData();
      Object.entries({ requestId, path, name: file.name, size: String(file.size), type: file.type }).forEach(([k, v]) => fd.set(k, v));
      const res = await recordUpload(fd);
      if (res.error) setError(res.error);
    }
    setBusy(null);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="grid gap-1.5">
      <input ref={input} type="file" accept={ACCEPTED_FILES.join(",")} multiple className="sr-only" id={`file-${requestId}`} onChange={(e) => upload(e.target.files)} disabled={!!busy} />
      <label
        htmlFor={`file-${requestId}`}
        className={`inline-flex w-fit cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
          again ? "border border-line bg-white text-ink hover:border-ink/40" : "bg-ink text-white hover:bg-ink-dark"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {busy ? `Uploading ${busy.length > 24 ? `${busy.slice(0, 22)}…` : busy}` : again ? "Add another file" : `Upload ${label.toLowerCase()}`}
      </label>
      {error && (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
