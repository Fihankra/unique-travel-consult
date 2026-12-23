import { cache } from "react";
import { redirect } from "next/navigation";
import { allPermissions, isPermission, type Permission } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";

export type Staff = {
  id: string;
  name: string;
  firstName: string | null;
  surname: string | null;
  email: string | null;
  phone: string | null;
  isAdmin: boolean;
  roleId: string;
  roleName: string;
  permissions: Permission[];
};

// The signed-in staff member, or null. Reads the session cookie, so call it inside <Suspense>.
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, first_name, surname, email, phone, staff_role:staff_roles(id, key, name, permissions)")
    .eq("id", userId)
    .maybeSingle();
  const role = profile?.staff_role as { id: string; key: string | null; name: string; permissions: string[] } | null | undefined;
  if (!profile || !role) return null;
  const isAdmin = role.key === "admin";
  return {
    id: profile.id,
    name: [profile.first_name, profile.surname].filter(Boolean).join(" ") || profile.email || "Staff",
    firstName: profile.first_name,
    surname: profile.surname,
    email: profile.email,
    phone: profile.phone,
    isAdmin,
    roleId: role.id,
    roleName: role.name,
    permissions: isAdmin ? allPermissions : role.permissions.filter(isPermission),
  };
});

export const can = (staff: Staff | null, permission: Permission) => !!staff?.permissions.includes(permission);

// Where to send someone who opens a page their role doesn't allow: the dashboard, which
// everyone on the team can see (it only shows what their role allows).
export function homeFor() {
  return "/admin";
}

// Use at the top of every admin page and admin server action.
export async function requireStaff(next = "/admin"): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  return staff;
}

// Pages: signed-out visitors go to login; staff without the permission go to their own home page.
export async function requirePermission(permission: Permission, next = "/admin"): Promise<Staff> {
  const staff = await requireStaff(next);
  if (!can(staff, permission)) redirect(homeFor());
  return staff;
}

export async function requireAdmin(next = "/admin"): Promise<Staff> {
  const staff = await requireStaff(next);
  if (!staff.isAdmin) redirect(homeFor());
  return staff;
}

// Server actions: refuse instead of redirecting.
export async function assertPermission(permission: Permission): Promise<Staff> {
  const staff = await requireStaff();
  if (!can(staff, permission)) throw new Error("You don't have access to do that.");
  return staff;
}
