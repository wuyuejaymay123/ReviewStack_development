import Link from "next/link";
import { Show, SignInButton } from "@clerk/nextjs";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqPageJsonLd } from "@/lib/seo/jsonLd";
import {
  DOES,
  DOES_NOT,
  FAQ_ITEMS,
  HERO_HEADLINE,
  HERO_SUBHEAD,
  PRICING,
  SHORT_DESCRIPTION,
} from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "ReviewStack",
  description: SHORT_DESCRIPTION,
  path: "/",
});

export default function LandingPage() {
  const previewFaq = FAQ_ITEMS.slice(0, 4);

  return (
    <MarketingShell>
      <JsonLd data={faqPageJsonLd(previewFaq)} />
      <section className="mx-auto max-w-5xl px-6 pb-16 pt-16">
        <p className="mb-4 text-sm font-medium text-teal">ReviewStack</p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-ink md:text-5xl">
          {HERO_HEADLINE}
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-secondary">
          {HERO_SUBHEAD}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Show when="signed-out">
            <SignInButton mode="modal" forceRedirectUrl="/app">
              <button
                type="button"
                className="rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
              >
                Start free trial
              </button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/app"
              className="rounded-md bg-teal px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
            >
              Go to Overview
            </Link>
          </Show>
          <Link
            href="/pricing"
            className="rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink"
          >
            See pricing
          </Link>
          <Link
            href="/how-it-works"
            className="rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink"
          >
            How it works
          </Link>
        </div>
      </section>

      <section className="border-y border-border/60 bg-surface/40">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-14 md:grid-cols-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Confirmed rubric</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              AI drafts criteria and anchors. You confirm before any resume is
              scored.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink">Evidence quotes</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Every score ties back to text from the resume — not a black box.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink">Human decisions</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              No auto-reject. Advance, hold, or pass stays with you.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-14">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          For small HR teams and solo recruiters
        </h2>
        <p className="mt-3 max-w-2xl text-ink-secondary">
          Screen batches of PDF/DOCX resumes against a shared rubric — faster
          than inbox triage, with evidence you can show a hiring manager.{" "}
          ${PRICING.subscriptionMonthly}/month for {PRICING.analysesPerMonth}{" "}
          analyses, or start with a {PRICING.trialAnalyses}-analysis free trial.
          Available globally in USD; AI processing uses third-party providers
          (see Privacy).
        </p>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-teal">
              What ReviewStack does
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              {DOES.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-teal">
              What it does not do
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              {DOES_NOT.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-4 text-sm font-medium">
          <Link href="/product" className="text-teal hover:underline">
            Product overview →
          </Link>
          <Link href="/use-cases/smb-hr" className="text-teal hover:underline">
            SMB HR use case →
          </Link>
          <Link href="/compare/ats" className="text-teal hover:underline">
            vs ATS →
          </Link>
        </div>
      </section>

      <section className="border-t border-border/60 bg-surface/40">
        <div className="mx-auto max-w-5xl px-6 py-14">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Frequently asked questions
          </h2>
          <dl className="mt-8 space-y-6">
            {previewFaq.map((item) => (
              <div key={item.question}>
                <dt className="font-medium text-ink">{item.question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
          <Link
            href="/faq"
            className="mt-8 inline-block text-sm font-medium text-teal hover:underline"
          >
            View all FAQ →
          </Link>
        </div>
      </section>
    </MarketingShell>
  );
}
