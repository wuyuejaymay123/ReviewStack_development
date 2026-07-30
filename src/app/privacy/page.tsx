import Link from "next/link";
import { MarketingShell } from "@/components/seo/MarketingShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { RETENTION, SUPPORT_EMAIL } from "@/lib/seo/productFacts";
import { buildPageMetadata } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "ReviewStack Privacy Policy: account data, resume retention, AI subprocessors, Clerk auth, and Paddle payments.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ])}
      />
      <main className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: July 2026</p>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-ink-secondary">
          <p>
            We process account data (email, name via Clerk) and workplace data
            you upload (job descriptions, resumes, review decisions) to provide
            the ReviewStack service.
          </p>
          <p>
            Resume files and derived analysis results are stored in our backend
            (Convex) and deleted on the retention schedule (
            {RETENTION.resumeDays} days from first successful upload) or when
            you delete a job/account. Notifications are retained for{" "}
            {RETENTION.notificationDays} days.
          </p>
          <p>
            AI providers process resume text to generate rubrics and scores.
            Payment data is handled by Paddle; we do not store card numbers.
            Authentication is provided by Clerk (Google / Microsoft).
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
          <p>
            Related:{" "}
            <Link href="/terms" className="font-medium text-teal hover:underline">
              Terms
            </Link>
            {" · "}
            <Link href="/faq" className="font-medium text-teal hover:underline">
              FAQ
            </Link>
          </p>
        </div>
      </main>
    </MarketingShell>
  );
}
