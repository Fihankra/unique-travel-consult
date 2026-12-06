import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Lock, ShieldCheck } from "lucide-react";
import { EligibilityWizard } from "@/components/eligibility-wizard";

export const metadata: Metadata = {
  title: "Check your eligibility",
  description:
    "Free 3-minute eligibility check for studying in the USA, UK, Canada, Australia, Germany, Ireland or Finland. A counsellor reviews your answers and contacts you with your options.",
};

export default function EligibilityPage() {
  return (
    <section className="bg-surface">
      <div className="mx-auto max-w-3xl px-5 py-16 sm:py-20">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Check your eligibility</h1>
        <p className="mt-4 text-lg leading-relaxed">
          Answer a few quick questions about your studies and plans. A counsellor will review them and tell you which
          countries, universities and courses fit you.
        </p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink">
          <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-brand-dark" /> About 3 minutes</li>
          <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-dark" /> Free, no obligation</li>
          <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-brand-dark" /> Your details stay private</li>
        </ul>

        <div className="mt-10">
          <Suspense fallback={<div className="h-[520px] animate-pulse rounded-card border border-line bg-white" />}>
            <EligibilityWizard />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
