import {
  BRAND,
  FAQ_ITEMS,
  PRICING,
  SHORT_DESCRIPTION,
  SUPPORT_EMAIL,
  TAGLINE,
} from "./productFacts";
import { absoluteUrl } from "./site";

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND,
    url: absoluteUrl("/"),
    email: SUPPORT_EMAIL,
    description: TAGLINE,
    logo: absoluteUrl("/opengraph-image"),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND,
    url: absoluteUrl("/"),
    description: SHORT_DESCRIPTION,
    publisher: { "@type": "Organization", name: BRAND },
  };
}

export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: BRAND,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: absoluteUrl("/"),
    description: TAGLINE,
    offers: [
      {
        "@type": "Offer",
        name: "Monthly subscription",
        price: String(PRICING.subscriptionMonthly),
        priceCurrency: PRICING.currency,
        description: `${PRICING.analysesPerMonth} resume analyses per billing period`,
        url: absoluteUrl("/pricing"),
      },
      {
        "@type": "Offer",
        name: "Analysis top-up",
        price: String(PRICING.topUpPrice),
        priceCurrency: PRICING.currency,
        description: `${PRICING.topUpAnalyses} additional analyses`,
        url: absoluteUrl("/pricing"),
      },
    ],
  };
}

export function faqPageJsonLd(
  items: { question: string; answer: string }[] = FAQ_ITEMS,
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function breadcrumbJsonLd(
  crumbs: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export function articleJsonLd(args: {
  title: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: args.title,
    description: args.description,
    datePublished: args.datePublished,
    dateModified: args.dateModified ?? args.datePublished,
    author: { "@type": "Organization", name: BRAND },
    publisher: {
      "@type": "Organization",
      name: BRAND,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/opengraph-image"),
      },
    },
    mainEntityOfPage: absoluteUrl(args.path),
    image: absoluteUrl("/opengraph-image"),
  };
}
