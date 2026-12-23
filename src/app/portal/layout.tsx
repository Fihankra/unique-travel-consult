import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { studentSignOut } from "@/app/(site)/login/actions";
import { Toaster } from "@/components/admin/toaster";
import { LiveRefresh } from "@/components/live-refresh";
import { Logo } from "@/components/logo";
import { PortalNav } from "@/components/portal/portal-nav";
import { getStudent } from "@/lib/student";
import { createClient } from "@/lib/supabase/server";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: { default: "Student portal", template: "%s | Student portal" }, robots: { index: false, follow: false } };

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 pt-3">
          <Logo className="h-10 w-auto sm:h-11" />
          <Suspense fallback={null}>
            <Who />
          </Suspense>
        </div>
        <div className="mx-auto max-w-5xl px-3 sm:px-4">
          <Suspense fallback={<PortalNav unread={0} />}>
            <Nav />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">{children}</main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs">
          <span>
            Need help? Message your consultant, or WhatsApp us on{" "}
            <a href={whatsappLink(site.whatsapp[0].number)} className="font-semibold text-ink underline decoration-brand underline-offset-4">
              {site.whatsapp[0].display}
            </a>
          </span>
          <Link href="/" className="font-semibold text-ink hover:text-brand-dark">
            {site.name} website
          </Link>
        </div>
      </footer>
      <Toaster />
    </div>
  );
}

async function Who() {
  const student = await getStudent();
  if (!student) return null;
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-right text-sm sm:block">
        <span className="block font-semibold text-ink">{student.name}</span>
        <span className="block text-xs">{student.email}</span>
      </span>
      <form action={studentSignOut}>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink/40">
          <LogOut className="h-4 w-4" /> <span className="max-sm:sr-only">Log out</span>
        </button>
      </form>
    </div>
  );
}

async function Nav() {
  const student = await getStudent();
  if (!student) return <PortalNav unread={0} />;
  const supabase = await createClient();
  let q = supabase.from("application_messages").select("id", { count: "exact", head: true }).eq("application_id", student.application.id).eq("from_staff", true);
  if (student.application.student_last_read_at) q = q.gt("created_at", student.application.student_last_read_at);
  const { count } = await q;
  return (
    <>
      <PortalNav unread={count ?? 0} />
      {/* New consultant messages, document reviews and progress changes appear without a reload. */}
      <LiveRefresh channel="portal" tables={["application_messages", "document_requests", "applications"]} />
    </>
  );
}
