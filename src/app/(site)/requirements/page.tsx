import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck2 } from "lucide-react";
import { requirements } from "@/lib/site";

export const metadata: Metadata = { title: "Requirements", description: "Documents you need to apply to study abroad." };

export default function RequirementsPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="text-4xl font-extrabold">Requirements</h1>
      <p className="mt-4 text-lg">Prepare these documents before you start your application. PDF, JPG or PNG files up to 10 MB each.</p>
      <ul className="mt-10 grid gap-3">
        {requirements.map((r, i) => (
          <li key={r.key} className="flex gap-4 rounded-card border border-line p-5">
            <span className="font-display text-sm font-extrabold text-brand-dark">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <p className="flex items-center gap-2 font-semibold text-ink"><FileCheck2 className="h-4 w-4" /> {r.title}</p>
              <p className="mt-1 text-sm">{r.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link href="/eligibility" className="mt-10 inline-block rounded-full bg-ink px-6 py-3.5 font-semibold text-white">Check your eligibility</Link>
    </section>
  );
}
