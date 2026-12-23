import type { Metadata } from "next";
import { Suspense } from "react";
import { Sidebar, sidebarScript, type NavItem } from "@/components/admin/sidebar";
import { Toaster } from "@/components/admin/toaster";
import { LiveRefresh } from "@/components/live-refresh";
import { can, getStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface transition-[grid-template-columns] duration-200 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:collapsed:grid-cols-[4.75rem_minmax(0,1fr)]">
      {/* Apply the saved collapsed/expanded choice before the first paint. */}
      <script dangerouslySetInnerHTML={{ __html: sidebarScript }} />
      <Suspense fallback={<aside className="border-b border-line bg-white lg:h-screen lg:border-r lg:border-b-0" />}>
        <StaffSidebar />
      </Suspense>
      <main className="min-w-0 px-5 py-8 lg:px-10">{children}</main>
      <Toaster />
    </div>
  );
}

async function StaffSidebar() {
  const staff = await getStaff();
  if (!staff) return <Sidebar items={[]} person={null} signOut={signOut} />;

  const supabase = await createClient();
  const countNew = async (table: "eligibility_checks" | "inquiries") => {
    const { count } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "new");
    return count ?? 0;
  };
  const toReview = async () => {
    const { count } = await supabase.from("document_requests").select("id", { count: "exact", head: true }).eq("status", "submitted");
    return count ?? 0;
  };
  const [newLeads, newMessages, docsToReview] = await Promise.all([
    can(staff, "leads.view") ? countNew("eligibility_checks") : 0,
    can(staff, "messages.view") ? countNew("inquiries") : 0,
    can(staff, "students.view") ? toReview() : 0,
  ]);

  const items: NavItem[] = [{ href: "/admin", label: "Dashboard", icon: "dashboard" }];
  if (can(staff, "leads.view")) items.push({ href: "/admin/leads", label: "Leads", icon: "leads", badge: newLeads });
  if (can(staff, "messages.view")) items.push({ href: "/admin/messages", label: "Messages", icon: "messages", badge: newMessages });
  if (can(staff, "students.view")) items.push({ href: "/admin/students", label: "Students", icon: "students", badge: docsToReview });
  if (can(staff, "analytics.view")) items.push({ href: "/admin/analytics", label: "Analytics", icon: "analytics" });
  if (can(staff, "content.manage")) items.push({ href: "/admin/content", label: "Website content", icon: "content" });
  if (staff.isAdmin) items.push({ href: "/admin/documents", label: "Document checklist", icon: "documents" }, { href: "/admin/team", label: "Team", icon: "team" }, { href: "/admin/roles", label: "Roles", icon: "roles" });

  // Tables this person can see; any change re-renders the open page (and the badges above).
  const live = [
    ...(can(staff, "leads.view") ? ["eligibility_checks"] : []),
    ...(can(staff, "messages.view") ? ["inquiries"] : []),
    ...(can(staff, "analytics.view") ? ["page_views"] : []),
    ...(can(staff, "security.view") ? ["security_events"] : []),
    ...(can(staff, "students.view") ? ["applications", "document_requests", "application_messages"] : []),
    "notes",
  ];

  return (
    <>
      <Sidebar items={items} person={{ name: staff.name, roleName: staff.roleName, isAdmin: staff.isAdmin }} signOut={signOut} />
      <LiveRefresh channel="admin" tables={live} delay={3000} />
    </>
  );
}
