import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Get a sign-in link", robots: { index: false, follow: true } };

export default function ForgotPage() {
  return (
    <section className="bg-surface px-5 py-16 sm:py-24">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-card border border-line bg-white p-7 sm:p-8">
          <h1 className="text-3xl font-extrabold">Forgot your password?</h1>
          <p className="mt-1 text-sm">Enter the email you use with us and we&apos;ll send a one-time link to sign in and choose a new password.</p>
          <ForgotForm />
        </div>
        <p className="mt-5 text-center text-sm">
          <Link href="/login" className="font-semibold text-ink underline decoration-brand underline-offset-4">
            Back to login
          </Link>
        </p>
      </div>
    </section>
  );
}
