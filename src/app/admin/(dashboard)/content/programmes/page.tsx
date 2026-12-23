import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { StatusBadge } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth";
import { studyLevels, subjectAreas } from "@/lib/eligibility";
import { programIcon, programIcons } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";
import { saveProgram } from "../actions";
import {
  AddButton,
  field,
  FormFooter,
  labelClass,
  List,
  PublishedBox,
  Row,
  RowTools,
  SectionIntro,
} from "../ui";

export const metadata: Metadata = { title: "Programmes" };

type Program = {
  id: string;
  title: string;
  level_label: string;
  subject: string;
  level: string;
  description: string;
  icon: string;
  published: boolean;
};

export default function ProgrammesPage() {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-sm">Loading programmes…</p>
      }
    >
      <Programmes />
    </Suspense>
  );
}

async function Programmes() {
  await requirePermission("content.manage", "/admin/content/programmes");
  const supabase = await createClient();
  const { data } = await supabase
    .from("programs")
    .select(
      "id, title, level_label, subject, level, description, icon, published",
    )
    .order("sort_order")
    .order("created_at");
  const list = (data ?? []) as Program[];

  return (
    <div className="grid gap-6">
      <SectionIntro
        title="Top programmes"
        intro="The course cards on the home page. Each card opens the eligibility check with its subject and level already chosen. Phones show the first four."
      >
        <AddButton label="Add programme" title="Add a programme">
          <ProgramForm />
        </AddButton>
      </SectionIntro>
      <List empty="No programmes yet. Add the first one.">
        {list.map((p, i) => {
          const Icon = programIcon(p.icon);
          return (
            <Row key={p.id} published={p.published}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-soft">
                <Icon className="h-5 w-5 text-brand-dark" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">
                  {p.title}{" "}
                  <span className="ml-1 text-xs font-semibold text-body">
                    {p.level_label}
                  </span>
                </p>
                <p className="truncate text-sm">{p.description}</p>
              </div>
              {!p.published && <StatusBadge tone="muted">Hidden</StatusBadge>}
              <RowTools
                kind="program"
                id={p.id}
                name={p.title}
                published={p.published}
                first={i === 0}
                last={i === list.length - 1}
                edit={<ProgramForm program={p} />}
              />
            </Row>
          );
        })}
      </List>
    </div>
  );
}

function ProgramForm({ program }: { program?: Program }) {
  return (
    <ActionForm action={saveProgram} closeOnSuccess className="grid gap-4">
      {program && <input type="hidden" name="id" value={program.id} />}
      <label className={labelClass}>
        Programme
        <input
          name="title"
          required
          maxLength={80}
          defaultValue={program?.title}
          placeholder="e.g. Cyber Security"
          className={field}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Level shown on the card
          <input
            name="level_label"
            required
            maxLength={40}
            defaultValue={program?.level_label}
            placeholder="e.g. Master's"
            className={field}
          />
        </label>
        <label className={labelClass}>
          Icon
          <select
            name="icon"
            defaultValue={program?.icon ?? "graduation"}
            className={field}
          >
            {Object.entries(programIcons).map(([key, v]) => (
              <option key={key} value={key}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Eligibility subject
          <select
            name="subject"
            required
            defaultValue={program?.subject ?? ""}
            className={field}
          >
            <option value="" disabled>
              Choose…
            </option>
            {subjectAreas.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Eligibility level
          <select
            name="level"
            required
            defaultValue={program?.level ?? ""}
            className={field}
          >
            <option value="" disabled>
              Choose…
            </option>
            {studyLevels.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={labelClass}>
        Short description
        <textarea
          name="description"
          rows={3}
          maxLength={300}
          defaultValue={program?.description}
          className={field}
        />
      </label>
      <PublishedBox defaultChecked={program?.published ?? true} />
      <FormFooter saveLabel={program ? "Save changes" : "Add programme"} />
    </ActionForm>
  );
}
