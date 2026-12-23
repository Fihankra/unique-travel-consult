import { cacheLife, cacheTag } from "next/cache";
import { fallbackPrograms, type Program } from "@/lib/programs";
import { assetUrl, createPublicClient } from "@/lib/supabase/public";

// Published content managed from the admin. Each reader is cached and tagged so the
// admin can refresh it with revalidateTag("<tag>") after an edit.
export const contentTags = {
  schools: "partner-schools",
  partners: "partners",
  credentials: "credentials",
  testimonials: "testimonials",
  posts: "posts",
  programs: "programs",
} as const;

export type PartnerSchool = {
  id: string;
  name: string;
  logo: string | null;
  image: string | null;
  imageCredit: string | null;
  country: string;
  city: string | null;
  website: string | null;
  description: string | null;
  levels: string[];
  featured: boolean;
};

export type Partner = { id: string; name: string; type: "company" | "platform"; logo: string | null; website: string | null; description: string | null };

export type Credential = {
  id: string;
  title: string;
  issuer: string | null;
  number: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  file: string | null;
};

export type Testimonial = {
  id: string;
  name: string;
  photo: string | null;
  destination: string | null;
  university: string | null;
  course: string | null;
  quote: string;
  rating: number | null;
};

export type PostSummary = {
  slug: string;
  title: string;
  excerpt: string | null;
  cover: string | null;
  author: string | null;
  tags: string[];
  publishedAt: string;
};

export type Post = PostSummary & { body: string };

function logError(what: string, error: unknown) {
  console.error(`Content: could not load ${what}`, error);
}

export async function getPartnerSchools(): Promise<PartnerSchool[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.schools);
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("partner_schools")
    .select("id, name, logo_path, image_path, image_credit, country, city, website, description, levels, featured")
    .eq("published", true)
    .order("featured", { ascending: false })
    .order("sort_order")
    .order("name");
  if (error) return logError("partner schools", error), [];
  return data.map(({ logo_path, image_path, image_credit, ...r }) => ({
    ...r,
    logo: assetUrl(logo_path),
    image: assetUrl(image_path),
    imageCredit: image_credit,
  }));
}

export async function getPartners(): Promise<Partner[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.partners);
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("partners")
    .select("id, name, type, logo_path, website, description")
    .eq("published", true)
    .order("sort_order")
    .order("name");
  if (error) return logError("partners", error), [];
  return data.map((r) => ({ ...r, logo: assetUrl(r.logo_path) }));
}

export async function getCredentials(): Promise<Credential[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.credentials);
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("credentials")
    .select("id, title, issuer, number, issued_on, expires_on, file_path")
    .eq("published", true)
    .order("sort_order")
    .order("title");
  if (error) return logError("credentials", error), [];
  return data.map((r) => ({
    id: r.id,
    title: r.title,
    issuer: r.issuer,
    number: r.number,
    issuedOn: r.issued_on,
    expiresOn: r.expires_on,
    file: assetUrl(r.file_path),
  }));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.testimonials);
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("testimonials")
    .select("id, name, photo_path, destination, university, course, quote, rating")
    .eq("published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) return logError("testimonials", error), [];
  return data.map((r) => ({ ...r, photo: assetUrl(r.photo_path) }));
}

const postSummaryColumns = "slug, title, excerpt, cover_path, author, tags, published_at";

type PostRow = { slug: string; title: string; excerpt: string | null; cover_path: string | null; author: string | null; tags: string[]; published_at: string };

const toSummary = (r: PostRow): PostSummary => ({
  slug: r.slug,
  title: r.title,
  excerpt: r.excerpt,
  cover: assetUrl(r.cover_path),
  author: r.author,
  tags: r.tags,
  publishedAt: r.published_at,
});

export async function getPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.posts);
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("posts")
    .select(postSummaryColumns)
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) return logError("posts", error), [];
  return (data as PostRow[]).map(toSummary);
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.posts, `post:${slug}`);
  const db = createPublicClient();
  if (!db) return null;
  const { data, error } = await db
    .from("posts")
    .select(`${postSummaryColumns}, body`)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) return logError(`post ${slug}`, error), null;
  if (!data) return null;
  return { ...toSummary(data as PostRow), body: (data as PostRow & { body: string }).body };
}

export async function getPrograms(): Promise<Program[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(contentTags.programs);
  const db = createPublicClient();
  if (!db) return fallbackPrograms;
  const { data, error } = await db
    .from("programs")
    .select("id, title, level_label, subject, level, description, icon")
    .eq("published", true)
    .order("sort_order")
    .order("title");
  if (error) return logError("programmes", error), fallbackPrograms;
  return data.map(({ level_label, ...r }) => ({ ...r, levelLabel: level_label }));
}
