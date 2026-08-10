import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "Bulk resume screening",
  description:
    "Batch score PDF and DOCX resumes against one confirmed rubric. Evidence quotes included — no auto-reject.",
  path: "/use-cases/bulk-screening",
});

export default function BulkScreeningUseCasePage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases/bulk-screening" },
          { name: "Bulk screening", path: "/use-cases/bulk-screening" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          Bulk resume screening
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">
          Upload up to 100 searchable PDF/DOCX files per batch. Score them
          against the same confirmed rubric, then review evidence side by side.
        </p>
        <ul className="mt-8 space-y-3 text-ink-secondary">
          <li>• One rubric per job — consistent criteria across the batch</li>
          <li>• Quota settles on results or billable OCR/scoring in that run</li>
          <li>• Human review status and CSV export when you are ready</li>
          <li>• Text PDFs preferred; scanned PDFs use OCR when enabled</li>
        </ul>
        <p className="mt-8 text-ink-secondary">
          Deep dive:{" "}
          <Link
            href="/blog/bulk-resume-screening-smb"
            className="font-medium text-teal hover:underline"
          >
            Bulk resume screening for SMB hiring managers
          </Link>
          .
        </p>
        <Link
          href="/pricing"
          className="mt-10 inline-block rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
        >
          See pricing
        </Link>
      </main>
    </MarketingShell>
  );
}
