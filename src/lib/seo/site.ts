import type { Metadata } from "next";
import {
  BRAND,
  PRIMARY_KEYWORDS,
  SHORT_DESCRIPTION,
  TAGLINE,
} from "./productFacts";

export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.VERCEL_URL)
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

export function absoluteUrl(path = "/"): string {
  const base = getSiteUrl();
  if (!path || path === "/") return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

type BuildMetaArgs = {
  title: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
};

export function buildPageMetadata({
  title,
  description = SHORT_DESCRIPTION,
  path = "/",
  noIndex = false,
  type = "website",
  publishedTime,
  modifiedTime,
}: BuildMetaArgs): Metadata {
  const url = absoluteUrl(path);
  const fullTitle = title === BRAND ? BRAND : title;

  return {
    title: fullTitle,
    description,
    keywords: [...PRIMARY_KEYWORDS],
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      siteName: BRAND,
      title: fullTitle === BRAND ? `${BRAND} — ${TAGLINE}` : fullTitle,
      description,
      locale: "en_US",
      images: [
        {
          url: absoluteUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: `${BRAND} — ${TAGLINE}`,
        },
      ],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle === BRAND ? `${BRAND} — ${TAGLINE}` : fullTitle,
      description,
      images: [absoluteUrl("/twitter-image")],
    },
    robots: noIndex
      ? { index: false, follow: false, googleBot: { index: false, follow: false } }
      : { index: true, follow: true },
  };
}
