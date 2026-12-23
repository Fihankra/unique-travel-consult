import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Staff = { id: string; role: "counsellor" | "admin"; name: string; email: string | null };

// The signed-in staff member, or null. Reads the session cookie, so call it inside <Suspense>.
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase.from("profiles").select("id, role, first_name, surname, email").eq("id", userId).maybeSingle();
  if (!profile || (profile.role !== "admin" && profile.role !== "counsellor")) return null;
  return {
    id: profile.id,
    role: profile.role,
    name: [profile.first_name, profile.surname].filter(Boolean).join(" ") || profile.email || "Staff",
    email: profile.email,
  };
});

// Use at the top of every admin page and admin server action.
export async function requireStaff(next = "/admin"): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  return staff;
}
