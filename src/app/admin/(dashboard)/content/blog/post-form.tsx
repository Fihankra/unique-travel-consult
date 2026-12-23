import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { savePost } from "../actions";
import {
  field,
  FormFooter,
  labelClass,
  optionalTag,
  PublishedBox,
} from "../ui";
import { LocalDateTime } from "./local-date-time";

export type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  cover_path: string | null;
  author: string | null;
  tags: string[];
  published: boolean;
  published_at: string | null;
};

export function PostForm({ post }: { post?: PostRow }) {
  return (
    <ActionForm
      action={savePost}
      toastOnSuccess
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
    >
      {post && <input type="hidden" name="id" value={post.id} />}

      <div className="grid gap-4 rounded-card border border-line bg-white p-5">
        <label className={labelClass}>
          Title
          <input
            name="title"
            required
            maxLength={160}
            defaultValue={post?.title}
            placeholder="e.g. How to apply for a UK student visa from Ghana"
            className={`${field} text-base`}
          />
        </label>
        <label className={labelClass}>
          <span>Summary {optionalTag}</span>
          <textarea
            name="excerpt"
            rows={2}
            maxLength={300}
            defaultValue={post?.excerpt ?? ""}
            placeholder="One or two sentences shown on the blog page and in search results."
            className={field}
          />
        </label>
        <label className={labelClass}>
          Article
          <textarea
            name="body"
            rows={22}
            maxLength={60000}
            defaultValue={post?.body}
            className={`${field} font-mono text-[13px] leading-relaxed`}
          />
        </label>
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-ink">
            Formatting help
          </summary>
          <ul className="mt-2 grid gap-1 font-mono text-xs">
            <li>## Section heading &nbsp; ### Smaller heading</li>
            <li>
              **bold** &nbsp; *italic* &nbsp; [link text](https://example.com)
            </li>
            <li>- bullet point &nbsp; 1. numbered point</li>
            <li>&gt; a quote</li>
            <li>Leave an empty line between paragraphs.</li>
          </ul>
        </details>
      </div>

      <div className="grid gap-4 lg:sticky lg:top-6">
        <div className="grid gap-4 rounded-card border border-line bg-white p-5">
          <PublishedBox defaultChecked={post?.published ?? false}>
            Published
          </PublishedBox>
          <label className={labelClass}>
            <span>Publish date {optionalTag}</span>
            <LocalDateTime
              name="published_at"
              iso={post?.published_at ?? null}
              className={field}
            />
            <span className="text-xs font-normal text-body">
              Leave empty to use the moment you publish. A future date schedules
              the post.
            </span>
          </label>
          <FormFooter saveLabel={post ? "Save" : "Create post"} />
          {post?.published && (
            <Link
              href={`/blog/${post.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline"
            >
              View on the website <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
        <div className="grid gap-4 rounded-card border border-line bg-white p-5">
          <ImageField
            name="cover_path"
            folder="posts"
            label="Cover image"
            hint="A wide image, at least 1200 px across."
            defaultPath={post?.cover_path}
          />
          <label className={labelClass}>
            <span>Web address {optionalTag}</span>
            <span className="flex items-center gap-1 text-xs font-normal text-body">
              /blog/
              <input
                name="slug"
                maxLength={80}
                defaultValue={post?.slug}
                placeholder="made-from-the-title"
                pattern="[a-zA-Z0-9\- ]*"
                className={field}
              />
            </span>
          </label>
          <label className={labelClass}>
            <span>Author {optionalTag}</span>
            <input
              name="author"
              maxLength={100}
              defaultValue={post?.author ?? ""}
              placeholder="e.g. Unique Travel Consult"
              className={field}
            />
          </label>
          <label className={labelClass}>
            <span>Tags {optionalTag}</span>
            <input
              name="tags"
              maxLength={300}
              defaultValue={post?.tags.join(", ")}
              placeholder="visas, uk, scholarships"
              className={field}
            />
            <span className="text-xs font-normal text-body">
              Separate with commas.
            </span>
          </label>
        </div>
      </div>
    </ActionForm>
  );
}
