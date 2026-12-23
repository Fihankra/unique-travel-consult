"use client";

import { useId, useRef, useState } from "react";
import { FileText, ImagePlus, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024; // the `site-assets` bucket limit

function publicUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-assets/${path}`;
}

// Uploads a picture (or PDF, with allowPdf) to the public `site-assets` bucket as soon as it is
// chosen, and keeps its path in a hidden input called `name`. The form's server action saves the
// path and deletes the file it replaced.
export function ImageField({
  name,
  folder,
  label,
  hint,
  defaultPath,
  allowPdf = false,
  shape = "wide",
}: {
  name: string;
  folder: string;
  label: string;
  hint?: string;
  defaultPath?: string | null;
  allowPdf?: boolean;
  shape?: "wide" | "square" | "round";
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [path, setPath] = useState(defaultPath ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accepted = allowPdf ? [...IMAGE_TYPES, "application/pdf"] : IMAGE_TYPES;
  const isPdf = path.toLowerCase().endsWith(".pdf");

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!accepted.includes(file.type)) return setError(allowPdf ? "Choose a JPG, PNG, WebP or PDF file." : "Choose a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return setError("That file is larger than 5 MB. Try a smaller or compressed version.");
    setBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "file";
    const next = `${folder}/${crypto.randomUUID().slice(0, 8)}-${base}.${ext}`;
    const { error: upErr } = await createClient().storage.from("site-assets").upload(next, file, { contentType: file.type, upsert: false });
    setBusy(false);
    if (input.current) input.current.value = "";
    if (upErr) return setError("The upload didn't finish. Check your connection and try again.");
    setPath(next);
  }

  const frame = shape === "wide" ? "aspect-[16/9] w-full max-w-xs" : shape === "round" ? "h-24 w-24 rounded-full" : "h-24 w-24";

  return (
    <div className="grid content-start gap-1.5 text-sm">
      <span className="font-semibold text-ink">
        {label} <span className="font-normal text-body">(optional)</span>
      </span>
      <input type="hidden" name={name} value={path} />
      <div className="flex flex-wrap items-center gap-3">
        <div className={`relative grid shrink-0 place-items-center overflow-hidden border border-dashed border-line bg-surface ${shape === "round" ? "" : "rounded-lg"} ${frame}`}>
          {path && !isPdf ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of a just-uploaded file
            <img src={publicUrl(path)} alt="" className={`h-full w-full ${shape === "wide" ? "object-cover" : "object-contain p-1"}`} />
          ) : path ? (
            <a href={publicUrl(path)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 text-xs font-semibold text-ink">
              <FileText className="h-7 w-7" /> PDF
            </a>
          ) : (
            <ImagePlus className="h-6 w-6 text-body" aria-hidden />
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2 className="h-5 w-5 animate-spin text-ink" />
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} id={id} type="file" accept={accepted.join(",")} className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
          <label htmlFor={id} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink/40 ${busy ? "pointer-events-none opacity-60" : ""}`}>
            <ImagePlus className="h-3.5 w-3.5" /> {path ? "Replace" : "Upload"}
          </label>
          {path && (
            <button type="button" onClick={() => setPath("")} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-body hover:bg-surface hover:text-red-700">
              <X className="h-3.5 w-3.5" /> Remove
            </button>
          )}
        </div>
      </div>
      {hint && <p className="text-xs">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
