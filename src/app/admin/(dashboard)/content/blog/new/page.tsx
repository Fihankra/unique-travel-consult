import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { PostForm } from "../post-form";

export const metadata: Metadata = { title: "New post" };

export default function NewPostPage() {
  return (
    <div className="grid gap-4">
      <Link
        href="/admin/content/blog"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-ink hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All posts
      </Link>
      <Suspense
        fallback={<p className="py-20 text-center text-sm">Loading…</p>}
      >
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requirePermission("content.manage", "/admin/content/blog/new");
  return <PostForm />;
}
