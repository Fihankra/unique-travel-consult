import type { Metadata } from "next";
import { steps } from "@/lib/site";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="text-4xl font-extrabold">How it works</h1>
      <ol className="mt-10 grid gap-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-5 rounded-card border border-line p-6">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display font-extrabold text-ink">{i + 1}</span>
            <div>
              <h2 className="text-lg font-bold">{s.title}</h2>
              <p className="mt-1">{s.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
