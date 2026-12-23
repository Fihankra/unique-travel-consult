import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, FileCheck2, Mail, MessageCircle, Phone } from "lucide-react";
import { MessageThread, type ThreadMessage } from "@/components/message-thread";
import { StageTracker } from "@/components/stage-tracker";
import { flagFor, label, options, whatsappFor } from "@/lib/labels";
import { stageIndex, stages } from "@/lib/portal";
import { requireStudent } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Overview" };

export default function PortalHome() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading your portal…</p>}>
      <Overview />
    </Suspense>
  );
}

const card = "rounded-card border border-line bg-white p-5";

async function Overview() {
  const student = await requireStudent("/portal");
  const app = student.application;
  const supabase = await createClient();
  const [{ data: reqs }, { data: consultantRows }, { data: msgs }] = await Promise.all([
    supabase.from("document_requests").select("status, required").eq("application_id", app.id),
    supabase.rpc("my_consultant", { p_application: app.id }),
    supabase.from("application_messages").select("id, body, created_at, from_staff, sender_name").eq("application_id", app.id).order("created_at", { ascending: false }).limit(2),
  ]);
  const requests = reqs ?? [];
  const required = requests.filter((r) => r.required);
  const approved = required.filter((r) => r.status === "approved").length;
  const toUpload = requests.filter((r) => r.status === "pending" && r.required).length;
  const fix = requests.filter((r) => r.status === "rejected").length;
  const consultant = (consultantRows as { first_name: string | null; surname: string | null; email: string | null; phone: string | null }[] | null)?.[0];
  const consultantName = consultant ? [consultant.first_name, consultant.surname].filter(Boolean).join(" ") : null;
  const wa = whatsappFor(consultant?.phone);
  const current = stages[Math.max(0, stageIndex(app.status))];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Hello, {student.firstName || student.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm">
          {app.status === "withdrawn" ? "Your application has been withdrawn." : `Where things stand: ${current?.label.toLowerCase()}.`}
          {app.destination && ` Studying in ${label(options.destinationOptions, app.destination)} ${flagFor(app.destination)}`}
        </p>
      </div>

      <section className={card} aria-label="Your progress">
        <h2 className="mb-5 font-display text-lg font-bold">Your application</h2>
        <StageTracker status={app.status} />
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={`${card} flex flex-col`}>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <FileCheck2 className="h-5 w-5 text-brand-dark" /> Your documents
          </h2>
          <p className="mt-3 font-display text-3xl font-extrabold text-ink tabular-nums">
            {approved}
            <span className="text-lg text-body"> / {required.length}</span>
          </p>
          <p className="text-sm">required documents approved</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-ink" style={{ width: `${required.length ? (approved / required.length) * 100 : 0}%` }} />
          </div>
          <ul className="mt-4 grid gap-1 text-sm">
            {fix > 0 && <li className="font-semibold text-red-700">{fix} need a new upload</li>}
            {toUpload > 0 && <li className="text-ink">{toUpload} still to upload</li>}
            {fix === 0 && toUpload === 0 && required.length > 0 && <li className="text-ink">Nothing to upload right now.</li>}
          </ul>
          <Link href="/portal/documents" className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-ink hover:text-brand-dark">
            Go to documents <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className={card}>
          <h2 className="font-display text-lg font-bold">Your consultant</h2>
          {consultantName ? (
            <>
              <div className="mt-3 flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-sm font-bold text-white">
                  {consultantName
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")}
                </span>
                <div>
                  <p className="font-semibold text-ink">{consultantName}</p>
                  <p className="text-xs">Unique Travel Consult</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/portal/messages" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-dark">
                  <MessageCircle className="h-4 w-4" /> Message
                </Link>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1fb857]">
                    WhatsApp
                  </a>
                )}
                {consultant?.phone && (
                  <a href={`tel:${consultant.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-ink/40">
                    <Phone className="h-4 w-4" /> Call
                  </a>
                )}
                {consultant?.email && (
                  <a href={`mailto:${consultant.email}`} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-ink/40">
                    <Mail className="h-4 w-4" /> Email
                  </a>
                )}
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm">We&apos;re assigning a consultant to you. You can still send us a message.</p>
          )}
        </section>
      </div>

      <section className={card}>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Latest messages</h2>
          <Link href="/portal/messages" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-brand-dark">
            All messages <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <MessageThread messages={((msgs ?? []) as ThreadMessage[]).reverse()} side="student" empty="No messages yet. Your consultant will be in touch soon." />
      </section>
    </div>
  );
}
