import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { SUPPORT_EMAIL } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "Terms of Service",
  description:
    "ReviewStack Terms of Service: decision-support AI resume review, global availability, no auto-reject, acceptable use, and retention summary.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Terms", path: "/terms" },
        ])}
      />
      <main className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: August 2026</p>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-ink-secondary">
          <p>
            ReviewStack provides AI-assisted resume review tools for hiring
            teams worldwide. Scores and summaries are decision support only —
            you remain responsible for all hiring decisions. The product does
            not auto-reject candidates.
          </p>
          <p>
            You must have lawful rights to upload candidate materials in your
            jurisdiction. Do not upload content you are not authorized to
            process. Resume files are retained for a fixed period (90 days from
            first successful upload) unless deleted earlier.
          </p>
          <p>
            The service uses third-party infrastructure for authentication,
            storage, AI processing, optional OCR, and payments. AI and OCR
            providers may process data outside your country. See the{" "}
            <Link href="/privacy" className="font-medium text-teal hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
          <p>
            Paid subscriptions and top-ups are billed in USD through Paddle
            (Merchant of Record). Tax/VAT may be calculated at checkout.
            Refunds are not offered except where required by law. Fair-use and
            abuse limits may apply to protect service stability.
          </p>
          <p>
            Contact:{" "}
            <a
              className="font-medium text-teal hover:underline"
              href={`mailto:${SUPPORT_EMAIL}`}
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
      </main>
    </MarketingShell>
  );
}
