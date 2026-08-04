import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { DOES, DOES_NOT, SHORT_DESCRIPTION, TAGLINE } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "Product",
  description: `What ReviewStack does and does not do. ${TAGLINE} ${SHORT_DESCRIPTION}`,
  path: "/product",
});

export default function ProductPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Product", path: "/product" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          Product
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">{TAGLINE}</p>
        <p className="mt-4 text-ink-secondary">{SHORT_DESCRIPTION}</p>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-ink">What ReviewStack does</h2>
          <ul className="mt-4 space-y-3 text-ink-secondary">
            {DOES.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-teal">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-ink">
            What ReviewStack does not do
          </h2>
          <ul className="mt-4 space-y-3 text-ink-secondary">
            {DOES_NOT.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-teal">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-ink">Evidence-backed scoring</h2>
          <p className="mt-4 text-ink-secondary">
            The model rates criteria and returns evidence quotes. The backend
            verifies quotes against extracted resume text and computes the
            weighted 0–100 total. Hiring decisions remain with your team.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold text-ink">Compliance posture</h2>
          <p className="mt-4 text-ink-secondary">
            Available worldwide for small teams. We do not claim Local Law 144,
            GDPR certification, data-residency guarantees, or lawyer-approved
            policies. Third-party AI may process text outside your country. Use
            ReviewStack as decision support with human oversight — not as a
            regulated-industry compliance stack. See{" "}
            <Link href="/terms" className="font-medium text-teal hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-medium text-teal hover:underline">
              Privacy
            </Link>
            .
          </p>
        </section>

        <div className="mt-12 flex flex-wrap gap-4">
          <Link
            href="/how-it-works"
            className="rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            How it works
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
