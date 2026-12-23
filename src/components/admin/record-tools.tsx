import { Mail, MessageCircle, Phone } from "lucide-react";
import { addNote, setAssignee, setStatus } from "@/app/admin/(dashboard)/actions";
import { formatDateTime, whatsappFor, type Tone } from "@/lib/labels";
import { NoteForm } from "./note-form";
import { SubmitButton } from "./submit-button";
import { Panel } from "./ui";

type Kind = "lead" | "message";

export function StatusPicker({ kind, id, current, statuses, canEdit = true }: { kind: Kind; id: string; current: string; statuses: readonly { value: string; label: string; tone: Tone }[]; canEdit?: boolean }) {
  if (!canEdit) {
    return (
      <p className="text-sm">
        Status <span className="font-semibold text-ink">{statuses.find((s) => s.value === current)?.label ?? current}</span>
        <span className="ml-2 text-xs">(view only)</span>
      </p>
    );
  }
  return (
    <form action={setStatus} className="flex flex-wrap gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      {statuses.map((s) => (
        <SubmitButton
          key={s.value}
          name="status"
          value={s.value}
          aria-pressed={s.value === current}
          className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
            s.value === current ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink/40"
          }`}
        >
          {s.label}
        </SubmitButton>
      ))}
    </form>
  );
}

export function AssigneeForm({ kind, id, assignee, isMe, canEdit = true }: { kind: Kind; id: string; assignee: string | null; isMe: boolean; canEdit?: boolean }) {
  if (!canEdit) {
    return (
      <p className="text-sm">
        Handled by <span className="font-semibold text-ink">{assignee ?? "nobody yet"}</span>
      </p>
    );
  }
  return (
    <form action={setAssignee} className="flex flex-wrap items-center gap-3 text-sm">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <span>
        Handled by <span className="font-semibold text-ink">{assignee ?? "nobody yet"}</span>
      </span>
      {isMe ? (
        <SubmitButton name="assign" value="none" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
          Unassign
        </SubmitButton>
      ) : (
        <SubmitButton name="assign" value="me" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
          Assign to me
        </SubmitButton>
      )}
    </form>
  );
}

export function ContactButtons({ name, email, phone, whatsapp, subject }: { name: string; email: string; phone?: string | null; whatsapp?: string | null; subject: string }) {
  const wa = whatsappFor(whatsapp) ?? whatsappFor(phone);
  const firstName = name.split(" ")[0];
  const waText = encodeURIComponent(`Hello ${firstName}, this is Unique Travel Consult following up on your ${subject.toLowerCase()}.`);
  const btn = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition";
  return (
    <div className="flex flex-wrap gap-2">
      {wa && (
        <a href={`${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#25D366] text-white hover:bg-[#1fb857]`}>
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
      )}
      {phone && (
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`${btn} bg-ink text-white hover:bg-ink-dark`}>
          <Phone className="h-4 w-4" /> Call
        </a>
      )}
      <a href={`mailto:${email}?subject=${encodeURIComponent(`Your ${subject.toLowerCase()} | Unique Travel Consult`)}`} className={`${btn} border border-line bg-white text-ink hover:border-ink/40`}>
        <Mail className="h-4 w-4" /> Email
      </a>
    </div>
  );
}

export type Note = { id: number; body: string; created_at: string; author: string };

export function NotesPanel({ kind, id, notes, canEdit = true }: { kind: Kind | "student"; id: string; notes: Note[]; canEdit?: boolean }) {
  return (
    <Panel title="Team notes">
      <p className="-mt-3 mb-4 text-xs">Only staff can see these.</p>
      {canEdit ? <NoteForm kind={kind} id={id} action={addNote} /> : notes.length === 0 && <p className="text-sm">No notes yet.</p>}
      {notes.length > 0 && (
        <ol className="mt-5 grid gap-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-lg bg-surface px-4 py-3">
              <p className="text-xs">
                <span className="font-semibold text-ink">{n.author}</span> · {formatDateTime(n.created_at)}
              </p>
              <p className="mt-1 text-sm whitespace-pre-line text-ink">{n.body}</p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
