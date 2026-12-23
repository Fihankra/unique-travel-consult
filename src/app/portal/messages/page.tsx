import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { MessageThread, type ThreadMessage } from "@/components/message-thread";
import { requireStudent } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";
import { sendMessage } from "../actions";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Messages</h1>
        <p className="mt-1 text-sm">Your conversation with your consultant. We usually reply within one working day.</p>
      </div>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading messages…</p>}>
        <Conversation />
      </Suspense>
    </div>
  );
}

async function Conversation() {
  const student = await requireStudent("/portal/messages");
  const supabase = await createClient();
  const { data } = await supabase.from("application_messages").select("id, body, created_at, from_staff, sender_name").eq("application_id", student.application.id).order("created_at");
  await supabase.rpc("mark_messages_read", { p_application: student.application.id });
  return (
    <section className="rounded-card border border-line bg-white p-5">
      <MessageThread messages={(data ?? []) as ThreadMessage[]} side="student" empty="No messages yet. Ask your consultant anything about your application." />
      <ActionForm action={sendMessage} resetOnSuccess className="mt-4 grid gap-2">
        <textarea
          name="body"
          required
          rows={3}
          maxLength={4000}
          placeholder="Write a message…"
          aria-label="Message"
          className="w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
        />
        <div className="flex justify-end">
          <SubmitButton className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-ink-dark">Send</SubmitButton>
        </div>
      </ActionForm>
    </section>
  );
}
