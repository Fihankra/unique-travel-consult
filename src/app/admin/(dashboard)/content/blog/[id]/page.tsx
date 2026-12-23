import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "../../ui";
import { PostForm, type PostRow } from "../post-form";
import { SavedToast } from "../saved-toast";

export const metadata: Metadata = { title: "Edit post" };

export default function EditPostPage({
  params,
}: PageProps<"/admin/content/blog/[id]">) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm">Loading…</p>}>
      <Editor params={params} />
      <SavedToast />
    </Suspense>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("content.manage", `/admin/content/blog/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select(
      "id, slug, title, excerpt, body, cover_path, author, tags, published, published_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const post = data as PostRow;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/content/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> All posts
        </Link>
        <DeleteButton
          kind="post"
          id={post.id}
          name={post.title}
          then="list"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-body hover:bg-red-50 hover:text-red-700"
        />
      </div>
      <PostForm key={post.id} post={post} />
    </div>
  );
}
