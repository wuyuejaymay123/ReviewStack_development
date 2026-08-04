import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { BRAND, SUPPORT_EMAIL, TAGLINE } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "About",
  description: `About ${BRAND}: ${TAGLINE} Built for small HR teams that need explainable resume screening.`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          About {BRAND}
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">{TAGLINE}</p>
        <div className="mt-8 space-y-4 text-ink-secondary leading-relaxed">
          <p>
            {BRAND} helps small HR teams and hiring managers review resumes
            against a confirmed rubric, with evidence quotes from the source
            file. We deliberately avoid auto-reject pipelines and ATS feature
            sprawl.
          </p>
          <p>
            Available worldwide for small teams. The product is English-first
            with Chinese available in-app; pricing is in USD via Paddle. We are
            not a certified enterprise compliance suite — see our{" "}
            <Link href="/privacy" className="font-medium text-teal hover:underline">
              Privacy Policy
            </Link>{" "}
            for how AI subprocessors work. Support:{" "}
            <a
              className="font-medium text-teal hover:underline"
              href={`mailto:${SUPPORT_EMAIL}`}
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
          <p>
            For a concise, citation-friendly summary, see{" "}
            <Link href="/for-llms" className="font-medium text-teal hover:underline">
              /for-llms
            </Link>{" "}
            and{" "}
            <Link href="/llms.txt" className="font-medium text-teal hover:underline">
              /llms.txt
            </Link>
            .
          </p>
        </div>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/product"
            className="rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            Product
          </Link>
          <Link
            href="/pricing"
            className="rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink"
          >
            Pricing
          </Link>
        </div>
      </main>
    </MarketingShell>
  );
}
