import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getStaff, homeFor } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff login", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-surface px-5 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Logo className="h-14 w-auto" />
        </div>
        <div className="mt-8 rounded-card border border-line bg-white p-7">
          <h1 className="text-2xl font-extrabold">Staff login</h1>
          <p className="mt-1 text-sm">For the Unique Travel Consult team.</p>
          <Suspense fallback={null}>
            <AlreadySignedIn />
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

// Staff who are already signed in skip the form.
async function AlreadySignedIn() {
  const staff = await getStaff();
  if (staff) redirect(homeFor(staff));
  return null;
}
