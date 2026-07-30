import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "ReviewStack vs ATS",
  description:
    "ReviewStack is AI-assisted resume review with evidence — not an applicant tracking system. See how it differs from ATS tools.",
  path: "/compare/ats",
});

export default function CompareAtsPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Compare", path: "/compare/ats" },
          { name: "vs ATS", path: "/compare/ats" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          ReviewStack vs an ATS
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">
          ReviewStack is not an ATS alternative. It is a focused resume
          screening tool for evidence-backed scores and human review.
        </p>

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-ink">
                <th className="py-3 pr-4 font-semibold">Capability</th>
                <th className="py-3 pr-4 font-semibold">ReviewStack</th>
                <th className="py-3 font-semibold">Typical ATS</th>
              </tr>
            </thead>
            <tbody className="text-ink-secondary">
              <tr className="border-b border-border/70">
                <td className="py-3 pr-4">Rubric-based resume scoring</td>
                <td className="py-3 pr-4">Yes, with evidence quotes</td>
                <td className="py-3">Sometimes keyword filters only</td>
              </tr>
              <tr className="border-b border-border/70">
                <td className="py-3 pr-4">Auto-reject candidates</td>
                <td className="py-3 pr-4">No</td>
                <td className="py-3">Often configurable</td>
              </tr>
              <tr className="border-b border-border/70">
                <td className="py-3 pr-4">Pipeline / interview stages</td>
                <td className="py-3 pr-4">No</td>
                <td className="py-3">Yes</td>
              </tr>
              <tr className="border-b border-border/70">
                <td className="py-3 pr-4">Offer / onboarding</td>
                <td className="py-3 pr-4">No</td>
                <td className="py-3">Often yes</td>
              </tr>
              <tr>
                <td className="py-3 pr-4">Best fit</td>
                <td className="py-3 pr-4">SMB batch resume review</td>
                <td className="py-3">Full recruiting ops</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-8 text-ink-secondary">
          Many teams will keep their ATS (or spreadsheet) and use ReviewStack
          for the screening pass. Read more in{" "}
          <Link
            href="/blog/ai-resume-screening-not-ats"
            className="font-medium text-teal hover:underline"
          >
            AI resume screening is not an ATS replacement
          </Link>
          .
        </p>
        <Link
          href="/pricing"
          className="mt-8 inline-block rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
        >
          See pricing
        </Link>
      </main>
    </MarketingShell>
  );
}
