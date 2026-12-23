"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/admin/action-form";
import { assertPermission } from "@/lib/auth";
import { contentTags } from "@/lib/content";
import {
  destinationOptions,
  studyLevels,
  subjectAreas,
} from "@/lib/eligibility";
import { isProgramIcon } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// What each kind of content is stored as
// ---------------------------------------------------------------------------
const kinds = {
  school: {
    table: "partner_schools",
    tag: contentTags.schools,
    folder: "schools",
    files: ["logo_path", "image_path"],
    noun: "University",
    sorted: false,
  },
  partner: {
    table: "partners",
    tag: contentTags.partners,
    folder: "partners",
    files: ["logo_path"],
    noun: "Partner",
    sorted: true,
  },
  credential: {
    table: "credentials",
    tag: contentTags.credentials,
    folder: "credentials",
    files: ["file_path"],
    noun: "Credential",
    sorted: true,
  },
  testimonial: {
    table: "testimonials",
    tag: contentTags.testimonials,
    folder: "testimonials",
    files: ["photo_path"],
    noun: "Story",
    sorted: true,
  },
  post: {
    table: "posts",
    tag: contentTags.posts,
    folder: "posts",
    files: ["cover_path"],
    noun: "Post",
    sorted: false,
  },
  program: {
    table: "programs",
    tag: contentTags.programs,
    folder: "programs",
    files: [],
    noun: "Programme",
    sorted: true,
  },
} as const;

type Kind = keyof typeof kinds;
const isKind = (v: unknown): v is Kind => typeof v === "string" && v in kinds;

const uuid = z.uuid();
const fail = (error: string): FormState => ({ error, at: Date.now() });
const ok = (message: string): FormState => ({ ok: message, at: Date.now() });

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Keep it under ${max} characters.` });
const optional = (max: number) =>
  text(max)
    .optional()
    .transform((v) => v || null);
const required = (what: string, max: number) =>
  text(max).min(1, { error: `Enter ${what}.` });
const url = z
  .string()
  .trim()
  .max(300)
  .optional()
  .transform((v) => (v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null))
  .refine((v) => v === null || URL.canParse(v), {
    error: "Enter a valid web address, e.g. https://www.example.ac.uk",
  });
const date = z
  .string()
  .optional()
  .transform((v) => v || null)
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    error: "Enter a valid date.",
  });
const checked = (formData: FormData, name: string) =>
  formData.getAll(name).includes("on");
const values = <T extends readonly { value: string }[]>(list: T) =>
  new Set(list.map((o) => o.value));

// A file path from <ImageField>: empty, or a file in this kind's own folder.
function filePath(kind: Kind, value: FormDataEntryValue | null) {
  const v = String(value ?? "").trim();
  if (!v) return null;
  const { folder } = kinds[kind];
  // Seeded university photos live in schools/ too; anything else must be in the kind's folder.
  return new RegExp(`^${folder}/[a-z0-9][a-z0-9._-]{0,120}$`).test(v)
    ? v
    : undefined;
}

function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Please check the form.";
}

async function removeFiles(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p && !/^https?:\/\//.test(p));
  if (list.length === 0) return;
  const supabase = await createClient();
  const { error } = await supabase.storage.from("site-assets").remove(list);
  if (error) console.error("Content: could not delete replaced files", error);
}

// Inserts or updates one row, deletes files it no longer uses and refreshes the public pages.
async function saveRow(
  kind: Kind,
  id: string | null,
  row: Record<string, unknown>,
) {
  const { table, files, sorted } = kinds[kind];
  const supabase = await createClient();

  if (id) {
    const { data: old, error: readErr } = await supabase
      .from(table)
      .select(files.length ? files.join(", ") : "id")
      .eq("id", id)
      .maybeSingle();
    if (readErr || !old)
      return { error: "This item no longer exists. Reload the page." };
    const { data, error } = await supabase
      .from(table)
      .update(row)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: dbMessage(error) };
    const before = old as unknown as Record<string, string | null>;
    await removeFiles(
      files
        .filter((f) => before[f] && before[f] !== row[f])
        .map((f) => before[f]),
    );
    updateTag(kinds[kind].tag);
    return { id };
  }

  let insert = row;
  if (sorted) {
    const { data: last } = await supabase
      .from(table)
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    insert = {
      ...row,
      sort_order: ((last?.sort_order as number | undefined) ?? 0) + 10,
    };
  }
  const { data, error } = await supabase
    .from(table)
    .insert(insert)
    .select("id")
    .single();
  if (error || !data) return { error: dbMessage(error) };
  updateTag(kinds[kind].tag);
  return { id: data.id as string };
}

function dbMessage(error: { code?: string; message?: string } | null) {
  if (error?.code === "23505")
    return "That web address (slug) is already used by another post. Choose a different one.";
  if (error?.code === "42501")
    return "You don't have access to change website content.";
  if (error) console.error("Content: save failed", error);
  return "Could not save. Please try again.";
}

const idFrom = (formData: FormData) => {
  const raw = formData.get("id");
  if (!raw) return null;
  const parsed = uuid.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
};

// ---------------------------------------------------------------------------
// Universities
// ---------------------------------------------------------------------------
const levelValues = values(studyLevels);
const destinationValues = values(destinationOptions);

const schoolSchema = z.object({
  name: required("the university's name", 120),
  country: z
    .string()
    .refine((v) => destinationValues.has(v), { error: "Choose a country." }),
  city: optional(80),
  website: url,
  description: optional(600),
  image_credit: optional(200),
});

export async function saveSchool(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const id = idFrom(formData);
  const parsed = schoolSchema.safeParse(Object.fromEntries(formData));
  if (id === undefined) return fail("Something went wrong. Reload the page.");
  if (!parsed.success) return fail(firstError(parsed.error));
  const logo = filePath("school", formData.get("logo_path"));
  const image = filePath("school", formData.get("image_path"));
  if (logo === undefined || image === undefined)
    return fail("An upload didn't finish. Upload the picture again.");

  const row = {
    ...parsed.data,
    levels: formData
      .getAll("levels")
      .map(String)
      .filter((v) => levelValues.has(v)),
    logo_path: logo,
    image_path: image,
    image_credit: image ? parsed.data.image_credit : null,
    featured: checked(formData, "featured"),
    published: checked(formData, "published"),
  };
  const res = await saveRow("school", id, row);
  if (res.error) return fail(res.error);
  return ok(`${row.name} saved.`);
}

// ---------------------------------------------------------------------------
// Partners (companies and platforms we work with)
// ---------------------------------------------------------------------------
const partnerSchema = z.object({
  name: required("the partner's name", 120),
  type: z.enum(["company", "platform"], { error: "Choose a type." }),
  website: url,
  description: optional(400),
});

export async function savePartner(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const id = idFrom(formData);
  const parsed = partnerSchema.safeParse(Object.fromEntries(formData));
  if (id === undefined) return fail("Something went wrong. Reload the page.");
  if (!parsed.success) return fail(firstError(parsed.error));
  const logo = filePath("partner", formData.get("logo_path"));
  if (logo === undefined)
    return fail("The logo upload didn't finish. Upload it again.");
  const res = await saveRow("partner", id, {
    ...parsed.data,
    logo_path: logo,
    published: checked(formData, "published"),
  });
  if (res.error) return fail(res.error);
  return ok(`${parsed.data.name} saved.`);
}

// ---------------------------------------------------------------------------
// Credentials (licences, registrations, certificates)
// ---------------------------------------------------------------------------
const credentialSchema = z
  .object({
    title: required("a title", 140),
    issuer: optional(140),
    number: optional(80),
    issued_on: date,
    expires_on: date,
  })
  .refine((d) => !d.issued_on || !d.expires_on || d.expires_on >= d.issued_on, {
    error: "The expiry date is before the issue date.",
  });

export async function saveCredential(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const id = idFrom(formData);
  const parsed = credentialSchema.safeParse(Object.fromEntries(formData));
  if (id === undefined) return fail("Something went wrong. Reload the page.");
  if (!parsed.success) return fail(firstError(parsed.error));
  const file = filePath("credential", formData.get("file_path"));
  if (file === undefined)
    return fail("The file upload didn't finish. Upload it again.");
  const res = await saveRow("credential", id, {
    ...parsed.data,
    file_path: file,
    published: checked(formData, "published"),
  });
  if (res.error) return fail(res.error);
  return ok(`${parsed.data.title} saved.`);
}

// ---------------------------------------------------------------------------
// Student stories (testimonials)
// ---------------------------------------------------------------------------
const testimonialSchema = z.object({
  name: required("the student's name", 100),
  destination: z
    .string()
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || destinationValues.has(v), {
      error: "Choose a country.",
    }),
  university: optional(140),
  course: optional(140),
  quote: required("what the student said", 1200),
  rating: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 5), {
      error: "Choose a rating from 1 to 5.",
    }),
});

export async function saveTestimonial(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const id = idFrom(formData);
  const parsed = testimonialSchema.safeParse(Object.fromEntries(formData));
  if (id === undefined) return fail("Something went wrong. Reload the page.");
  if (!parsed.success) return fail(firstError(parsed.error));
  const photo = filePath("testimonial", formData.get("photo_path"));
  if (photo === undefined)
    return fail("The photo upload didn't finish. Upload it again.");
  const res = await saveRow("testimonial", id, {
    ...parsed.data,
    photo_path: photo,
    published: checked(formData, "published"),
  });
  if (res.error) return fail(res.error);
  return ok(`${parsed.data.name}'s story saved.`);
}

// ---------------------------------------------------------------------------
// Programmes on the home page
// ---------------------------------------------------------------------------
const subjectValues = values(subjectAreas);

const programSchema = z.object({
  title: required("the programme name", 80),
  level_label: required("a level label, e.g. Master's", 40),
  subject: z
    .string()
    .refine((v) => subjectValues.has(v), { error: "Choose a subject area." }),
  level: z
    .string()
    .refine((v) => levelValues.has(v), { error: "Choose a study level." }),
  description: text(300).default(""),
  icon: z.string().refine(isProgramIcon, { error: "Choose an icon." }),
});

export async function saveProgram(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const id = idFrom(formData);
  const parsed = programSchema.safeParse(Object.fromEntries(formData));
  if (id === undefined) return fail("Something went wrong. Reload the page.");
  if (!parsed.success) return fail(firstError(parsed.error));
  const res = await saveRow("program", id, {
    ...parsed.data,
    published: checked(formData, "published"),
  });
  if (res.error) return fail(res.error);
  return ok(`${parsed.data.title} saved.`);
}

// ---------------------------------------------------------------------------
// Blog posts (edited on their own page, not in a dialog)
// ---------------------------------------------------------------------------
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

const postSchema = z.object({
  title: required("a title", 160),
  slug: z.string().trim().max(80).optional(),
  excerpt: optional(300),
  body: z
    .string()
    .max(60000, { error: "The article is too long." })
    .default(""),
  author: optional(100),
  tags: z
    .string()
    .optional()
    .transform((v) =>
      [
        ...new Set(
          (v ?? "")
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        ),
      ]
        .slice(0, 8)
        .map((t) => t.slice(0, 30)),
    ),
  published_at: z
    .string()
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || !Number.isNaN(Date.parse(v)), {
      error: "Enter a valid publish date.",
    }),
});

export async function savePost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const id = idFrom(formData);
  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (id === undefined) return fail("Something went wrong. Reload the page.");
  if (!parsed.success) return fail(firstError(parsed.error));
  const cover = filePath("post", formData.get("cover_path"));
  if (cover === undefined)
    return fail("The cover upload didn't finish. Upload it again.");

  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug)
    return fail("Enter a web address (slug) using letters and numbers.");
  const published = checked(formData, "published");
  if (published && !parsed.data.body.trim())
    return fail("Write the article before publishing it.");
  // The form sends local time from <input type="datetime-local">, with the browser's offset.
  const offset = Number(formData.get("tz_offset") ?? 0);
  const publishedAt = parsed.data.published_at
    ? new Date(
        Date.parse(`${parsed.data.published_at}Z`) +
          (Number.isFinite(offset) ? offset : 0) * 60_000,
      ).toISOString()
    : published
      ? new Date().toISOString()
      : null;

  const { published_at: _ignored, ...rest } = parsed.data;
  void _ignored;
  const row = {
    ...rest,
    slug,
    cover_path: cover,
    published,
    published_at: publishedAt,
  };
  const res = await saveRow("post", id, row);
  if (res.error) return fail(res.error);
  updateTag(`post:${slug}`);
  if (!id) redirect(`/admin/content/blog/${res.id}?saved=1`);
  return ok(published ? "Saved and published." : "Draft saved.");
}

// ---------------------------------------------------------------------------
// Shared: show/hide, reorder, delete
// ---------------------------------------------------------------------------
export async function togglePublished(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const kind = formData.get("kind");
  const id = uuid.safeParse(formData.get("id"));
  if (!isKind(kind) || !id.success)
    return fail("Something went wrong. Reload the page.");
  const { table, tag } = kinds[kind];
  const supabase = await createClient();
  const { data: row } = await supabase
    .from(table)
    .select(
      kind === "post" ? "published, published_at, slug, body" : "published",
    )
    .eq("id", id.data)
    .maybeSingle();
  if (!row) return fail("This item no longer exists.");
  const current = row as unknown as {
    published: boolean;
    published_at?: string | null;
    slug?: string;
    body?: string;
  };
  const publish = !current.published;
  if (kind === "post" && publish && !current.body?.trim())
    return fail("Write the article before publishing it.");
  const update: Record<string, unknown> = { published: publish };
  if (kind === "post" && publish && !current.published_at)
    update.published_at = new Date().toISOString();
  const { error } = await supabase.from(table).update(update).eq("id", id.data);
  if (error) return fail(dbMessage(error));
  updateTag(tag);
  if (current.slug) updateTag(`post:${current.slug}`);
  return ok(
    publish ? "Now showing on the website." : "Hidden from the website.",
  );
}

export async function moveItem(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const kind = formData.get("kind");
  const id = uuid.safeParse(formData.get("id"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  if (!isKind(kind) || !kinds[kind].sorted || !id.success)
    return fail("Something went wrong.");
  const { table, tag } = kinds[kind];
  const supabase = await createClient();
  const { data } = await supabase
    .from(table)
    .select("id")
    .order("sort_order")
    .order("created_at");
  const list = (data ?? []) as { id: string }[];
  const i = list.findIndex((r) => r.id === id.data);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return {};
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(
    list.map((r, k) =>
      supabase
        .from(table)
        .update({ sort_order: (k + 1) * 10 })
        .eq("id", r.id),
    ),
  );
  updateTag(tag);
  return {};
}

export async function deleteItem(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertPermission("content.manage");
  const kind = formData.get("kind");
  const id = uuid.safeParse(formData.get("id"));
  if (!isKind(kind) || !id.success)
    return fail("Something went wrong. Reload the page.");
  const { table, tag, files, noun } = kinds[kind];
  const supabase = await createClient();
  const { data: row } = await supabase
    .from(table)
    .select(["id", ...files, ...(kind === "post" ? ["slug"] : [])].join(", "))
    .eq("id", id.data)
    .maybeSingle();
  if (!row) return fail("This item was already removed.");
  const { error } = await supabase.from(table).delete().eq("id", id.data);
  if (error) return fail(dbMessage(error));
  const r = row as unknown as Record<string, string | null>;
  await removeFiles(files.map((f) => r[f]));
  updateTag(tag);
  if (r.slug) updateTag(`post:${r.slug}`);
  if (kind === "post" && formData.get("then") === "list")
    redirect("/admin/content/blog");
  return ok(`${noun} removed.`);
}
