import type { Metadata } from "next";
import { Suspense } from "react";
import { School, Star } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { StatusBadge } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth";
import { destinations } from "@/lib/destinations";
import { studyLevels } from "@/lib/eligibility";
import { createClient } from "@/lib/supabase/server";
import { saveSchool } from "../actions";
import {
  AddButton,
  field,
  FormFooter,
  labelClass,
  optionalTag,
  PublishedBox,
  Row,
  RowTools,
  SectionIntro,
  Thumb,
} from "../ui";

export const metadata: Metadata = { title: "Universities" };

type School = {
  id: string;
  name: string;
  country: string;
  city: string | null;
  website: string | null;
  description: string | null;
  levels: string[];
  logo_path: string | null;
  image_path: string | null;
  image_credit: string | null;
  featured: boolean;
  published: boolean;
};

export default function UniversitiesPage() {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-sm">Loading universities…</p>
      }
    >
      <Universities />
    </Suspense>
  );
}

async function Universities() {
  await requirePermission("content.manage", "/admin/content/universities");
  const supabase = await createClient();
  const { data } = await supabase
    .from("partner_schools")
    .select(
      "id, name, country, city, website, description, levels, logo_path, image_path, image_credit, featured, published",
    )
    .order("featured", { ascending: false })
    .order("name");
  const schools = (data ?? []) as School[];
  const groups = destinations.map((d) => ({
    d,
    list: schools.filter((s) => s.country === d.slug),
  }));

  return (
    <div className="grid gap-6">
      <SectionIntro
        title="Partner universities"
        intro="Shown on the Partner universities page, grouped by country. Published universities also scroll across the home page; featured ones come first."
      >
        <AddButton label="Add university" title="Add a university" wide>
          <SchoolForm />
        </AddButton>
      </SectionIntro>

      {schools.length === 0 && (
        <p className="rounded-card border border-dashed border-line bg-white px-6 py-14 text-center text-sm">
          No universities yet. Add the first one.
        </p>
      )}

      {groups
        .filter((g) => g.list.length > 0)
        .map(({ d, list }) => (
          <section key={d.slug} className="grid gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <span>{d.flag}</span> {d.name}{" "}
              <span className="font-normal text-body">({list.length})</span>
            </h3>
            <div className="overflow-hidden rounded-card border border-line bg-white">
              <ul className="divide-y divide-line">
                {list.map((s) => (
                  <Row key={s.id} published={s.published}>
                    <Thumb path={s.image_path ?? s.logo_path} icon={School} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                        {s.name}
                        {s.featured && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-dark">
                            <Star className="h-3.5 w-3.5 fill-current" />{" "}
                            Featured
                          </span>
                        )}
                      </p>
                      <p className="truncate text-sm">
                        {[
                          s.city,
                          s.levels
                            .map(
                              (l) =>
                                studyLevels
                                  .find((x) => x.value === l)
                                  ?.label.replace(/ \(.*\)/, "") ?? l,
                            )
                            .join(", "),
                        ]
                          .filter(Boolean)
                          .join(" · ") || "No details yet"}
                      </p>
                    </div>
                    {!s.published && (
                      <StatusBadge tone="muted">Hidden</StatusBadge>
                    )}
                    <RowTools
                      kind="school"
                      id={s.id}
                      name={s.name}
                      published={s.published}
                      sortable={false}
                      wide
                      edit={<SchoolForm school={s} />}
                    />
                  </Row>
                ))}
              </ul>
            </div>
          </section>
        ))}
    </div>
  );
}

function SchoolForm({ school }: { school?: School }) {
  return (
    <ActionForm action={saveSchool} closeOnSuccess className="grid gap-4">
      {school && <input type="hidden" name="id" value={school.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={`${labelClass} sm:col-span-2`}>
          Name
          <input
            name="name"
            required
            maxLength={120}
            defaultValue={school?.name}
            placeholder="e.g. York St John University"
            className={field}
          />
        </label>
        <label className={labelClass}>
          Country
          <select
            name="country"
            required
            defaultValue={school?.country ?? ""}
            className={field}
          >
            <option value="" disabled>
              Choose…
            </option>
            {destinations.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span>City {optionalTag}</span>
          <input
            name="city"
            maxLength={80}
            defaultValue={school?.city ?? ""}
            placeholder="e.g. York"
            className={field}
          />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          <span>Website {optionalTag}</span>
          <input
            name="website"
            type="text"
            inputMode="url"
            maxLength={300}
            defaultValue={school?.website ?? ""}
            placeholder="https://www.yorksj.ac.uk"
            className={field}
          />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          <span>Short description {optionalTag}</span>
          <textarea
            name="description"
            rows={3}
            maxLength={600}
            defaultValue={school?.description ?? ""}
            className={field}
          />
        </label>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold text-ink">
          Study levels offered
        </legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {studyLevels.map((l) => (
            <label
              key={l.value}
              className="flex items-center gap-2 text-sm text-ink"
            >
              <input
                type="checkbox"
                name="levels"
                value={l.value}
                defaultChecked={school?.levels.includes(l.value)}
                className="h-4 w-4 accent-[#012562]"
              />
              {l.label.replace(/ \(.*\)/, "")}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <ImageField
          name="image_path"
          folder="schools"
          label="Campus photo"
          hint="A wide photo of the campus or main building. JPG, PNG or WebP up to 5 MB."
          defaultPath={school?.image_path}
        />
        <ImageField
          name="logo_path"
          folder="schools"
          label="Logo"
          shape="square"
          defaultPath={school?.logo_path}
        />
      </div>
      <label className={labelClass}>
        <span>Photo credit {optionalTag}</span>
        <input
          name="image_credit"
          maxLength={200}
          defaultValue={school?.image_credit ?? ""}
          placeholder="Only if the photo's licence asks for it, e.g. Photo: Jane Doe / CC BY-SA 4.0"
          className={field}
        />
      </label>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            name="featured"
            defaultChecked={school?.featured}
            className="h-4 w-4 accent-[#012562]"
          />{" "}
          Featured (listed first)
        </label>
        <PublishedBox defaultChecked={school?.published ?? true} />
      </div>
      <FormFooter saveLabel={school ? "Save changes" : "Add university"} />
    </ActionForm>
  );
}
