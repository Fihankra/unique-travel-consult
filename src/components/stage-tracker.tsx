import { Check } from "lucide-react";
import { stageIndex, stages } from "@/lib/portal";

// The application steps, with the current one highlighted.
export function StageTracker({ status, audience = "student" }: { status: string; audience?: "student" | "staff" }) {
  if (status === "withdrawn") return <p className="rounded-lg bg-surface px-4 py-3 text-sm">This application has been withdrawn.</p>;
  const current = Math.max(0, stageIndex(status));
  const done = status === "completed";
  return (
    <ol className="grid gap-0 sm:grid-cols-6">
      {stages.map((s, i) => {
        const state = done || i < current ? "done" : i === current ? "current" : "next";
        return (
          <li key={s.value} className="relative flex gap-3 pb-5 sm:block sm:pb-0">
            {/* connector */}
            {i < stages.length - 1 && (
              <span
                aria-hidden
                className={`absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5 sm:top-[15px] sm:left-[calc(50%+18px)] sm:h-0.5 sm:w-[calc(100%-36px)] ${state === "done" ? "bg-ink" : "bg-line"}`}
              />
            )}
            <span
              className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold sm:mx-auto ${
                state === "done" ? "bg-ink text-white" : state === "current" ? "bg-brand text-ink ring-4 ring-brand-soft" : "border-2 border-line bg-white text-body"
              }`}
            >
              {state === "done" ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <div className="sm:mt-2 sm:px-1 sm:text-center">
              <p className={`text-sm font-semibold ${state === "next" ? "text-body" : "text-ink"}`}>{s.label}</p>
              {state === "current" && <p className="mt-0.5 text-xs">{audience === "student" ? s.student : s.staff}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
