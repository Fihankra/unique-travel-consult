import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import { CtaBand } from "@/components/cta-band";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { getPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Blog",
  description: "Guides and news for students planning to study abroad: applications, scholarships, visas and student life.",
};

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <>
      <PageHeader title="Blog" intro="Guides, tips and news to help you plan your studies abroad." />

      <div className="mx-auto max-w-6xl px-5 py-16">
        {posts.length === 0 ? (
          <EmptyState icon={Newspaper} title="First articles coming soon">
            We are writing guides on applications, scholarships and student visas. Meanwhile, our{" "}
            <Link href="/faq" className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4">
              FAQ
            </Link>{" "}
            answers the most common questions.
          </EmptyState>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition hover:border-brand">
                  <div className="relative aspect-[16/9] bg-brand-soft">
                    {p.cover ? (
                      <Image src={p.cover} alt="" fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                    ) : (
                      <Newspaper className="absolute inset-0 m-auto h-10 w-10 text-brand-dark" aria-hidden />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-sm">{formatDate(p.publishedAt)}</p>
                    <h2 className="mt-2 text-xl font-bold group-hover:text-brand-dark">{p.title}</h2>
                    {p.excerpt && <p className="mt-2 line-clamp-3">{p.excerpt}</p>}
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-ink">
                      Read article <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CtaBand />
    </>
  );
}
