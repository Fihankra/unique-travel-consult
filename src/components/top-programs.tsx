import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "./section";
import { getPrograms } from "@/lib/content";
import { programIcon } from "@/lib/programs";

export async function TopPrograms() {
  const programs = await getPrograms();
  if (programs.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <SectionHeading
        title="Top programmes"
        intro="The courses our students ask about most. Choose one to check your eligibility, or tell us what you would like to study."
      />
      <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 max-sm:[&>li:nth-child(n+5)]:hidden">
        {programs.map((p) => {
          const Icon = programIcon(p.icon);
          return (
            <li key={p.id || p.title}>
              <Link
                href={`/eligibility?subject=${p.subject}&level=${p.level}`}
                className="group flex h-full flex-col rounded-card border border-line bg-white p-6 transition hover:-translate-y-1 hover:border-brand hover:shadow-lg hover:shadow-black/5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft">
                    <Icon className="h-5 w-5 text-brand-dark" aria-hidden />
                  </span>
                  <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-ink">
                    {p.levelLabel}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{p.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-ink">
                  Check eligibility{" "}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-12 text-center">
        <Link
          href="/eligibility"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white transition hover:bg-ink-dark"
        >
          View more programmes <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
