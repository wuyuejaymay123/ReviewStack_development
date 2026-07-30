import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "How it works",
  description:
    "Step-by-step: create a job, confirm an AI-drafted rubric, upload PDF/DOCX resumes, review evidence-backed scores, and keep humans in the hiring loop.",
  path: "/how-it-works",
});

const STEPS = [
  {
    title: "1. Create a job",
    body: "Paste or write the job description. ReviewStack scopes screening to that role.",
  },
  {
    title: "2. Confirm the scoring rubric",
    body: "AI drafts 3–6 criteria with weights and 0–4 anchors. You edit and confirm before scoring.",
  },
  {
    title: "3. Upload a batch",
    body: "Add PDF or DOCX resumes (searchable text). Up to 100 files per batch within size and page limits.",
  },
  {
    title: "4. Score with evidence",
    body: "Each successful analysis returns criterion ratings plus quotes from the source text. Totals are computed server-side.",
  },
  {
    title: "5. Human review",
    body: "Mark review status, inspect evidence, and export CSV. No auto-reject.",
  },
];

export default function HowItWorksPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "How it works", path: "/how-it-works" },
        ])}
      />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          How it works
        </h1>
        <p className="mt-4 text-lg text-ink-secondary">
          A focused screening loop for small HR teams — rubric first, evidence
          always, humans decide.
        </p>
        <ol className="mt-12 space-y-8">
          {STEPS.map((step) => (
            <li key={step.title}>
              <h2 className="text-xl font-semibold text-ink">{step.title}</h2>
              <p className="mt-2 text-ink-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-wrap gap-4">
          <Link
            href="/sign-up"
            className="rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            Start free trial
          </Link>
          <Link
            href="/product"
            className="rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink"
          >
            Product details
          </Link>
        </div>
      </main>
    </MarketingShell>
  );
}
