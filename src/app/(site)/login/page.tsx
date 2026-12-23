import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getStudent } from "@/lib/student";
import { StudentLoginForm } from "./login-form";

export const metadata: Metadata = { title: "Student login", description: "Sign in to your Unique Travel Consult student portal." };

export default function StudentLoginPage() {
  return (
    <section className="bg-surface px-5 py-16 sm:py-24">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-card border border-line bg-white p-7 sm:p-8">
          <h1 className="text-3xl font-extrabold">Student login</h1>
          <p className="mt-1 text-sm">Upload your documents, follow your application and message your consultant.</p>
          <Suspense fallback={null}>
            <AlreadySignedIn />
            <StudentLoginForm />
          </Suspense>
        </div>
        <p className="mt-5 text-center text-sm">
          Not a student with us yet?{" "}
          <Link href="/eligibility" className="font-semibold text-ink underline decoration-brand underline-offset-4">
            Start with a free eligibility check
          </Link>
        </p>
      </div>
    </section>
  );
}

async function AlreadySignedIn() {
  if (await getStudent()) redirect("/portal");
  return null;
}
