import type { MetadataRoute } from "next";
import { getAllPosts } from "@/content/blog";
import { getSiteUrl } from "@/lib/seo/site";

const STATIC_PATHS = [
  "/",
  "/product",
  "/how-it-works",
  "/pricing",
  "/faq",
  "/about",
  "/blog",
  "/terms",
  "/privacy",
  "/for-llms",
  "/compare/ats",
  "/use-cases/smb-hr",
  "/use-cases/bulk-screening",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: path === "/" ? base : `${base}${path}`,
    lastModified: now,
    changeFrequency: path === "/" || path === "/pricing" ? "weekly" : "monthly",
    priority:
      path === "/"
        ? 1
        : path === "/pricing" || path === "/product"
          ? 0.9
          : 0.7,
  }));

  const blogEntries: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(post.dateModified ?? post.datePublished),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticEntries, ...blogEntries];
}
