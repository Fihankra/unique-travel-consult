import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Newspaper, Pencil, Plus } from "lucide-react";
import { StatusBadge } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import {
  iconBtn,
  List,
  primary,
  Row,
  RowTools,
  SectionIntro,
  Thumb,
} from "../ui";

export const metadata: Metadata = { title: "Blog" };

type Post = {
  id: string;
  slug: string;
  title: string;
  cover_path: string | null;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

export default function BlogAdminPage() {
  return (
    <Suspense
      fallback={<p className="py-20 text-center text-sm">Loading posts…</p>}
    >
      <Posts />
    </Suspense>
  );
}

async function Posts() {
  await requirePermission("content.manage", "/admin/content/blog");
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, slug, title, cover_path, published, published_at, updated_at")
    .order("published_at", { ascending: false, nullsFirst: true })
    .order("updated_at", { ascending: false });
  const list = (data ?? []) as Post[];
  const now = new Date().toISOString();

  return (
    <div className="grid gap-6">
      <SectionIntro
        title="Blog"
        intro="Guides and news for students. Drafts stay private until you publish them."
      >
        <Link href="/admin/content/blog/new" className={primary}>
          <Plus className="h-4 w-4" /> New post
        </Link>
      </SectionIntro>
      <List empty="No posts yet. Write the first one.">
        {list.map((p) => {
          const scheduled =
            p.published && p.published_at && p.published_at > now;
          return (
            <Row key={p.id} published={p.published}>
              <Thumb path={p.cover_path} icon={Newspaper} />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/content/blog/${p.id}`}
                  className="font-semibold text-ink hover:underline"
                >
                  {p.title}
                </Link>
                <p className="truncate text-sm">
                  {p.published && p.published_at
                    ? `${scheduled ? "Scheduled for" : "Published"} ${formatDate(p.published_at)}`
                    : `Edited ${formatDate(p.updated_at)}`}{" "}
                  · /blog/{p.slug}
                </p>
              </div>
              {!p.published ? (
                <StatusBadge tone="muted">Draft</StatusBadge>
              ) : scheduled ? (
                <StatusBadge tone="active">Scheduled</StatusBadge>
              ) : (
                <StatusBadge tone="good">Live</StatusBadge>
              )}
              <Link
                href={`/admin/content/blog/${p.id}`}
                className={iconBtn}
                aria-label={`Edit ${p.title}`}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </Link>
              <RowTools
                kind="post"
                id={p.id}
                name={p.title}
                published={p.published}
                sortable={false}
              />
            </Row>
          );
        })}
      </List>
    </div>
  );
}
