import { formatDateTime } from "@/lib/labels";

export type ThreadMessage = { id: number; body: string; created_at: string; from_staff: boolean; sender_name: string | null };

// A conversation between a student and the team. `side` is who is reading: their own messages
// sit on the right. The list is reversed in CSS so it opens scrolled to the newest message.
export function MessageThread({ messages, side, empty }: { messages: ThreadMessage[]; side: "staff" | "student"; empty: string }) {
  if (messages.length === 0) return <p className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm">{empty}</p>;
  return (
    <div className="flex max-h-[28rem] flex-col-reverse overflow-y-auto rounded-lg bg-surface p-3">
      <ol className="grid gap-3">
        {messages.map((m) => {
          const mine = side === "staff" ? m.from_staff : !m.from_staff;
          return (
            <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line [overflow-wrap:anywhere] ${mine ? "rounded-br-sm bg-ink text-white" : "rounded-bl-sm border border-line bg-white text-ink"}`}>
                {m.body}
              </div>
              <p className="mt-1 px-1 text-[11px]">
                {mine ? "You" : (m.sender_name ?? (m.from_staff ? "Unique Travel Consult" : "Student"))}
                {side === "student" && m.from_staff && !mine ? " · Unique Travel Consult" : ""} · {formatDateTime(m.created_at)}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
