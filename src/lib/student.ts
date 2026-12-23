import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Student = {
  id: string;
  email: string | null;
  firstName: string | null;
  surname: string | null;
  name: string;
  application: {
    id: string;
    status: string;
    destination: string | null;
    study_level: string | null;
    course: string | null;
    preferred_intake: string | null;
    approved_at: string | null;
    student_last_read_at: string | null;
  };
};

// The signed-in student and their application, or null. Reads cookies: call inside <Suspense>.
export const getStudent = cache(async (): Promise<Student | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const [{ data: profile }, { data: app }] = await Promise.all([
    supabase.from("profiles").select("id, email, first_name, surname").eq("id", userId).maybeSingle(),
    supabase
      .from("applications")
      .select("id, status, destination, study_level, course, preferred_intake, approved_at, student_last_read_at")
      .eq("applicant_id", userId)
      .not("approved_at", "is", null)
      .order("approved_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (!profile || !app) return null;
  return {
    id: profile.id,
    email: profile.email,
    firstName: profile.first_name,
    surname: profile.surname,
    name: [profile.first_name, profile.surname].filter(Boolean).join(" ") || profile.email || "Student",
    application: app,
  };
});

export async function requireStudent(next = "/portal"): Promise<Student> {
  const student = await getStudent();
  if (!student) redirect(`/login?next=${encodeURIComponent(next)}`);
  return student;
}

// True when this session started from a one-time link in the last 30 minutes, so the
// student may choose a password without typing the old one.
export async function signedInByLinkRecently() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const amr = (data?.claims?.amr ?? []) as { method: string; timestamp: number }[];
  const cutoff = Date.now() / 1000 - 30 * 60;
  return amr.some((m) => ["otp", "magiclink", "recovery", "invite", "email"].includes(m.method) && m.timestamp >= cutoff);
}
