import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo/jsonLd";
import { FAQ_ITEMS, SUPPORT_EMAIL } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "FAQ",
  description:
    "Frequently asked questions about ReviewStack pricing, quota, file types, retention, AI scoring, and support.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          faqPageJsonLd(FAQ_ITEMS),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
        ]}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">FAQ</h1>
        <p className="mt-4 text-ink-secondary">
          Straight answers for small HR teams worldwide evaluating
          evidence-based resume screening.
        </p>
        <dl className="mt-12 space-y-8">
          {FAQ_ITEMS.map((item) => (
            <div key={item.question} id={slugify(item.question)}>
              <dt className="text-lg font-semibold text-ink">{item.question}</dt>
              <dd className="mt-2 text-ink-secondary leading-relaxed">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-12 text-sm text-ink-muted">
          Still stuck?{" "}
          <a
            className="font-medium text-teal hover:underline"
            href={`mailto:${SUPPORT_EMAIL}`}
          >
            {SUPPORT_EMAIL}
          </a>
          {" · "}
          <Link href="/pricing" className="font-medium text-teal hover:underline">
            Pricing
          </Link>
          {" · "}
          <Link href="/for-llms" className="font-medium text-teal hover:underline">
            Machine-readable facts
          </Link>
        </p>
      </main>
    </MarketingShell>
  );
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
