import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { AssigneeForm, ContactButtons, NotesPanel, StatusPicker } from "@/components/admin/record-tools";
import { Field, Panel, StatusBadge } from "@/components/admin/ui";
import { notesFor, staffName } from "@/lib/admin-data";
import { can, requirePermission } from "@/lib/auth";
import { flagFor, formatDateTime, inquiryStatuses, label, options } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Message" };

export default function MessagePage(props: PageProps<"/admin/messages/[id]">) {
  return (
    <div className="grid gap-6">
      <Link href="/admin/messages" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand-dark">
        <ArrowLeft className="h-4 w-4" /> All messages
      </Link>
      <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
        <Message params={props.params} />
      </Suspense>
    </div>
  );
}

async function Message({ params }: { params: PageProps<"/admin/messages/[id]">["params"] }) {
  const { id } = await params;
  const staff = await requirePermission("messages.view", `/admin/messages/${id}`);
  const canEdit = can(staff, "messages.manage");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: m }, notes] = await Promise.all([
    supabase.from("inquiries").select("*, assignee:profiles!inquiries_assigned_to_fkey(first_name, surname, email)").eq("id", id).maybeSingle(),
    notesFor("message", id),
  ]);
  if (!m) notFound();

  const st = inquiryStatuses.find((s) => s.value === m.status) ?? inquiryStatuses[0];
  const subject = label(options.contactSubjects, m.subject) ?? "Message";
  const hasPlans = m.current_location || m.destination || m.study_level || m.program || m.university || m.funding;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold">{m.name}</h1>
            <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
          </div>
          <p className="mt-1 text-sm">
            {subject} · received {formatDateTime(m.created_at)}
          </p>
        </div>
        <ContactButtons name={m.name} email={m.email} phone={m.phone} subject="message" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="grid gap-6">
          <Panel title="Status">
            <div className="grid gap-4">
              <StatusPicker kind="message" id={m.id} current={m.status} statuses={inquiryStatuses} canEdit={canEdit} />
              <AssigneeForm kind="message" id={m.id} assignee={staffName(m.assignee)} isMe={m.assigned_to === staff.id} canEdit={canEdit} />
            </div>
          </Panel>

          <Panel title="Message">
            <p className="text-base leading-relaxed whitespace-pre-line text-ink [overflow-wrap:anywhere]">{m.message}</p>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Contact">
              <dl className="grid gap-2.5">
                <Field label="Email">
                  <a href={`mailto:${m.email}`} className="underline decoration-brand underline-offset-4">
                    {m.email}
                  </a>
                </Field>
                <Field label="Phone">{m.phone}</Field>
                <Field label="Location">{m.current_location}</Field>
              </dl>
            </Panel>
            <Panel title="Study plans">
              {hasPlans ? (
                <dl className="grid gap-2.5">
                  <Field label="Country">{m.destination ? `${flagFor(m.destination)} ${label(options.destinationOptions, m.destination)}` : null}</Field>
                  <Field label="Level">{label(options.studyLevels, m.study_level)}</Field>
                  <Field label="Programme">{m.program}</Field>
                  <Field label="University">{m.university}</Field>
                  <Field label="Funding">{label(options.fundingOptions, m.funding)}</Field>
                </dl>
              ) : (
                <p className="text-sm">Not given.</p>
              )}
            </Panel>
          </div>
        </div>

        <NotesPanel kind="message" id={m.id} notes={notes} canEdit={canEdit} />
      </div>
    </>
  );
}
