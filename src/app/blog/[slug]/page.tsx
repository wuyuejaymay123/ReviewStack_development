import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogBody } from "@/components/seo/BlogBody";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPosts, getPost } from "@/content/blog";
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return buildPageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    publishedTime: post.datePublished,
    modifiedTime: post.dateModified ?? post.datePublished,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <MarketingShell>
      <JsonLd
        data={[
          articleJsonLd({
            title: post.title,
            description: post.description,
            path: `/blog/${post.slug}`,
            datePublished: post.datePublished,
            dateModified: post.dateModified,
          }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />
      <article className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm text-ink-muted">
          <Link href="/blog" className="text-teal hover:underline">
            Blog
          </Link>
          {" · "}
          <time dateTime={post.datePublished}>{post.datePublished}</time>
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink">
          {post.title}
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">{post.description}</p>
        <div className="mt-10">
          <BlogBody lines={post.body} />
        </div>
        <aside className="mt-12 rounded-xl border border-border bg-surface p-6">
          <p className="font-medium text-ink">Try ReviewStack</p>
          <p className="mt-2 text-sm text-ink-secondary">
            Evidence-backed resume review — humans make the hiring call.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/sign-up"
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-hover"
            >
              Start free trial
            </Link>
            <Link
              href="/pricing"
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink"
            >
              Pricing
            </Link>
            <Link
              href="/faq"
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink"
            >
              FAQ
            </Link>
          </div>
        </aside>
      </article>
    </MarketingShell>
  );
}
