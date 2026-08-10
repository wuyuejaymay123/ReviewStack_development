import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, softwareApplicationJsonLd } from "@/lib/seo/jsonLd";
import { PRICING, TAGLINE } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "Pricing",
  description: `ReviewStack pricing: $${PRICING.subscriptionMonthly}/month for ${PRICING.analysesPerMonth} analyses, $${PRICING.topUpPrice}/${PRICING.topUpAnalyses} top-ups, and a free trial of ${PRICING.trialAnalyses} analyses. ${TAGLINE}`,
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          softwareApplicationJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing" },
          ]),
        ]}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          Pricing
        </h1>
        <p className="mt-3 text-ink-secondary">
          Evidence-backed resume screening for small HR teams and solo
          recruiters. Confirm a rubric, score faster in batches, and keep every
          hiring call with humans. Transparent USD pricing via Paddle — no
          per-token surcharge inside the 20-page file cap.
        </p>

        <div className="mt-10 rounded-xl border border-border bg-surface p-8">
          <div className="text-sm font-medium text-teal">Monthly subscription</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-5xl font-semibold text-ink">
              ${PRICING.subscriptionMonthly}
            </span>
            <span className="text-ink-secondary">/ month</span>
          </div>
          <ul className="mt-6 space-y-2 text-sm text-ink-secondary">
            <li>
              {PRICING.analysesPerMonth} resume analyses per billing period
            </li>
            <li>Evidence quotes on every score · no auto-reject</li>
            <li>Unlimited active jobs on paid plans</li>
            <li>
              Top-ups: ${PRICING.topUpPrice} / {PRICING.topUpAnalyses} additional
              analyses (subscribers only)
            </li>
            <li>
              Free trial: {PRICING.trialAnalyses} analyses,{" "}
              {PRICING.trialActiveJobs} active job, no card
            </li>
          </ul>
          <p className="mt-6 text-xs text-ink-muted">{PRICING.taxNote}</p>
          <p className="mt-2 text-xs text-ink-muted">
            Quota settles when a successful analysis result is produced, or when
            paid OCR / scoring completes in that run—even if the result fails.
            Exact duplicates and pure parse failures release the reservation.
            Monthly entitlement does not roll over.
          </p>
          <Link
            href="/sign-up"
            className="mt-8 inline-block rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            Start free trial
          </Link>
        </div>

        <section className="mt-12 space-y-4 text-sm text-ink-secondary">
          <h2 className="text-xl font-semibold text-ink">Pricing FAQ</h2>
          <p>
            <strong className="text-ink">Is there an annual plan?</strong> Not at
            launch — monthly only.
          </p>
          <p>
            <strong className="text-ink">Refunds?</strong> None except where law
            requires — disclosed before payment.
          </p>
          <p>
            <strong className="text-ink">Payments?</strong> Checkout via Paddle
            (Merchant of Record). We do not store card numbers.
          </p>
          <p>
            More answers in the{" "}
            <Link href="/faq" className="font-medium text-teal hover:underline">
              FAQ
            </Link>
            .
          </p>
        </section>
      </main>
    </MarketingShell>
  );
}
