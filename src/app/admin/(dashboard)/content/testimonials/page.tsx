import type { Metadata } from "next";
import { Suspense } from "react";
import { Star, UserRound } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { StatusBadge } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth";
import { destinations } from "@/lib/destinations";
import { createClient } from "@/lib/supabase/server";
import { saveTestimonial } from "../actions";
import {
  AddButton,
  field,
  FormFooter,
  labelClass,
  List,
  optionalTag,
  PublishedBox,
  Row,
  RowTools,
  SectionIntro,
  Thumb,
} from "../ui";

export const metadata: Metadata = { title: "Student stories" };

type Story = {
  id: string;
  name: string;
  photo_path: string | null;
  destination: string | null;
  university: string | null;
  course: string | null;
  quote: string;
  rating: number | null;
  published: boolean;
};

export default function TestimonialsPage() {
  return (
    <Suspense
      fallback={<p className="py-20 text-center text-sm">Loading stories…</p>}
    >
      <Stories />
    </Suspense>
  );
}

async function Stories() {
  await requirePermission("content.manage", "/admin/content/testimonials");
  const supabase = await createClient();
  const { data } = await supabase
    .from("testimonials")
    .select(
      "id, name, photo_path, destination, university, course, quote, rating, published",
    )
    .order("sort_order")
    .order("created_at");
  const list = (data ?? []) as Story[];

  return (
    <div className="grid gap-6">
      <SectionIntro
        title="Student stories"
        intro="What students say about us, shown on the Student stories page. Only publish a story with the student's permission."
      >
        <AddButton label="Add story" title="Add a student story" wide>
          <StoryForm />
        </AddButton>
      </SectionIntro>
      <List empty="No stories yet. Add the first one.">
        {list.map((t, i) => (
          <Row key={t.id} published={t.published}>
            <Thumb path={t.photo_path} icon={UserRound} round />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                {t.name}
                {t.rating && (
                  <span
                    className="inline-flex items-center gap-0.5 text-xs text-brand-dark"
                    aria-label={`${t.rating} out of 5`}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" /> {t.rating}
                  </span>
                )}
              </p>
              <p className="truncate text-sm">“{t.quote}”</p>
            </div>
            {!t.published && <StatusBadge tone="muted">Hidden</StatusBadge>}
            <RowTools
              kind="testimonial"
              id={t.id}
              name={t.name}
              published={t.published}
              first={i === 0}
              last={i === list.length - 1}
              wide
              edit={<StoryForm story={t} />}
            />
          </Row>
        ))}
      </List>
    </div>
  );
}

function StoryForm({ story }: { story?: Story }) {
  return (
    <ActionForm action={saveTestimonial} closeOnSuccess className="grid gap-4">
      {story && <input type="hidden" name="id" value={story.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Student&apos;s name
          <input
            name="name"
            required
            maxLength={100}
            defaultValue={story?.name}
            placeholder="e.g. Ama O."
            className={field}
          />
        </label>
        <label className={labelClass}>
          <span>Country {optionalTag}</span>
          <select
            name="destination"
            defaultValue={story?.destination ?? ""}
            className={field}
          >
            <option value="">Not shown</option>
            {destinations.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span>University {optionalTag}</span>
          <input
            name="university"
            maxLength={140}
            defaultValue={story?.university ?? ""}
            className={field}
          />
        </label>
        <label className={labelClass}>
          <span>Course {optionalTag}</span>
          <input
            name="course"
            maxLength={140}
            defaultValue={story?.course ?? ""}
            placeholder="e.g. MSc Public Health"
            className={field}
          />
        </label>
      </div>
      <label className={labelClass}>
        What they said
        <textarea
          name="quote"
          required
          rows={5}
          maxLength={1200}
          defaultValue={story?.quote}
          className={field}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
        <ImageField
          name="photo_path"
          folder="testimonials"
          label="Photo"
          shape="round"
          hint="A clear, friendly photo of the student."
          defaultPath={story?.photo_path}
        />
        <label className={labelClass}>
          <span>Rating {optionalTag}</span>
          <select
            name="rating"
            defaultValue={story?.rating?.toString() ?? ""}
            className={field}
          >
            <option value="">No rating</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)} ({n})
              </option>
            ))}
          </select>
        </label>
      </div>
      <PublishedBox defaultChecked={story?.published ?? true} />
      <FormFooter saveLabel={story ? "Save changes" : "Add story"} />
    </ActionForm>
  );
}
