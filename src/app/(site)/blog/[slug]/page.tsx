import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Markdown } from "@/components/content/markdown";
import { CtaBand } from "@/components/cta-band";
import { getPost, getPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";

// Cache Components needs at least one param at build time; use a placeholder while there are no posts.
const PLACEHOLDER = "__placeholder__";

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = slug === PLACEHOLDER ? null : await getPost(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    openGraph: { type: "article", title: post.title, description: post.excerpt ?? undefined, images: post.cover ? [post.cover] : undefined },
  };
}

export default function PostPage(props: PageProps<"/blog/[slug]">) {
  return (
    <>
      <Suspense fallback={<div className="mx-auto min-h-[60vh] max-w-3xl px-5 py-16" />}>
        <Article params={props.params} />
      </Suspense>
      <CtaBand />
    </>
  );
}

async function Article({ params }: { params: PageProps<"/blog/[slug]">["params"] }) {
  const { slug } = await params;
  const post = slug === PLACEHOLDER ? null : await getPost(slug);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand-dark">
        <ArrowLeft className="h-4 w-4" /> All articles
      </Link>
      <h1 className="mt-6 text-4xl font-extrabold sm:text-5xl">{post.title}</h1>
      <p className="mt-4 text-sm">
        {formatDate(post.publishedAt)}
        {post.author && <> · {post.author}</>}
      </p>
      {post.cover && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-card">
          <Image src={post.cover} alt="" fill preload sizes="(min-width: 768px) 720px, 100vw" className="object-cover" />
        </div>
      )}
      <div className="mt-10">
        <Markdown source={post.body} />
      </div>
    </article>
  );
}
