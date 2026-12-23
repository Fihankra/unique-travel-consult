"use client";

import { useRef } from "react";
import { SubmitButton } from "./submit-button";

export function NoteForm({ kind, id, action }: { kind: string; id: string; action: (formData: FormData) => Promise<void> }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={async (formData) => {
        await action(formData);
        ref.current?.reset();
      }}
      className="grid gap-2"
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <textarea
        name="body"
        rows={3}
        required
        maxLength={4000}
        placeholder="e.g. Called, no answer. Will try again tomorrow."
        className="w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
      />
      <SubmitButton className="justify-self-end rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark">Add note</SubmitButton>
    </form>
  );
}
