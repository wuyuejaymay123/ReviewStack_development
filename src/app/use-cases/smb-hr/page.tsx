import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { PRICING } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "AI resume screening for SMB HR",
  description:
    "How small HR teams use ReviewStack for evidence-based resume screening without auto-reject workflows.",
  path: "/use-cases/smb-hr",
});

export default function SmbHrUseCasePage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases/smb-hr" },
          { name: "SMB HR", path: "/use-cases/smb-hr" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          AI resume screening for SMB HR teams
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">
          When you do not have a recruiting ops team, you still need a shared
          rubric, batch scoring, and evidence you can defend in a hiring
          meeting.
        </p>
        <section className="mt-10 space-y-4 text-ink-secondary leading-relaxed">
          <h2 className="text-xl font-semibold text-ink">Who this is for</h2>
          <p>
            Solo HR generalists, office managers who hire, and founding teams
            worldwide reviewing contractor or full-time applications — teams
            that need a shared rubric without an enterprise recruiting stack.
          </p>
          <h2 className="text-xl font-semibold text-ink">Typical outcome</h2>
          <p>
            A confirmed rubric for the role, a scored shortlist with source
            quotes, and a CSV you can share — without claiming the AI chose the
            hire.
          </p>
          <h2 className="text-xl font-semibold text-ink">Pricing fit</h2>
          <p>
            Start with {PRICING.trialAnalyses} free analyses, then $
            {PRICING.subscriptionMonthly}/month for {PRICING.analysesPerMonth}{" "}
            analyses if volume grows.
          </p>
        </section>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/how-it-works"
            className="rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            How it works
          </Link>
          <Link
            href="/use-cases/bulk-screening"
            className="rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink"
          >
            Bulk screening
          </Link>
        </div>
      </main>
    </MarketingShell>
  );
}
