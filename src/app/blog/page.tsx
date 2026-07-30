import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPosts } from "@/content/blog";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "Blog",
  description:
    "Articles on evidence-based resume screening, rubrics, bulk review, quota, and privacy for small HR teams.",
  path: "/blog",
});

export default function BlogIndexPage() {
  const posts = getAllPosts();

  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">Blog</h1>
        <p className="mt-4 text-ink-secondary">
          Practical writing on AI-assisted resume review with evidence — for
          small HR teams, not content farms.
        </p>
        <ul className="mt-12 space-y-8">
          {posts.map((post) => (
            <li key={post.slug} className="border-b border-border/70 pb-8">
              <p className="text-xs text-ink-muted">{post.datePublished}</p>
              <h2 className="mt-2 text-xl font-semibold text-ink">
                <Link
                  href={`/blog/${post.slug}`}
                  className="hover:text-teal"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm text-ink-secondary">{post.description}</p>
              <Link
                href={`/blog/${post.slug}`}
                className="mt-3 inline-block text-sm font-medium text-teal hover:underline"
              >
                Read →
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </MarketingShell>
  );
}
