import { createClient } from "@/lib/supabase/server";
import type { Note } from "@/components/admin/record-tools";

// Data for the admin pages. Row level security only lets staff read these tables;
// pages still call requireStaff() first.


export const cleanSearch = (q: unknown) =>
  typeof q === "string" ? q.replace(/[%,()*\\:."']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";

export const pageNumber = (p: unknown) => {
  const n = Number(p);
  return Number.isInteger(n) && n > 0 && n < 10000 ? n : 1;
};

type StaffName = { first_name: string | null; surname: string | null; email: string | null } | null;
export const staffName = (p: StaffName) => (p ? [p.first_name, p.surname].filter(Boolean).join(" ") || p.email || "Staff" : null);

export async function statusCounts(table: "eligibility_checks" | "inquiries", statuses: readonly string[]) {
  const supabase = await createClient();
  const results = await Promise.all(
    ["all", ...statuses].map(async (s) => {
      let q = supabase.from(table).select("id", { count: "exact", head: true });
      if (s !== "all") q = q.eq("status", s);
      const { count } = await q;
      return [s, count ?? 0] as const;
    }),
  );
  return Object.fromEntries(results) as Record<string, number>;
}

export async function notesFor(kind: "lead" | "message" | "student", id: string): Promise<Note[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notes")
    .select("id, body, created_at, author:profiles!notes_author_id_fkey(first_name, surname, email)")
    .eq(kind === "lead" ? "eligibility_check_id" : kind === "message" ? "inquiry_id" : "application_id", id)
    .order("created_at", { ascending: false });
  return (data ?? []).map((n) => ({ id: n.id, body: n.body, created_at: n.created_at, author: staffName(n.author as unknown as StaffName) ?? "Staff" }));
}
