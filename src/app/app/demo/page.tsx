"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function DemoPage() {
  const { t } = useI18n();
  const data = useQuery(api.demo.workspace);

  return (
    <AppShell
      title={t("demo.title")}
      subtitle={t("demo.subtitle")}
      actions={
        <Link
          href="/app/jobs/new"
          className="rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
        >
          {t("demo.createReal")}
        </Link>
      }
    >
      {!data ? (
        <p className="text-sm text-ink-secondary">{t("common.loading")}</p>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-ink-secondary">{data.demo.note}</p>
          <h2 className="text-base font-semibold text-ink">
            {data.demo.jobTitle}
          </h2>
          <ul className="space-y-3">
            {data.demo.candidates.map(
              (c: {
                id: string;
                label: string;
                score: number;
                strength: string;
                concern: string;
                quote: string;
              }) => (
              <li
                key={c.id}
                className="rounded-lg border border-border bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink">{c.label}</span>
                  <span className="text-lg font-semibold tabular-nums text-ink">
                    {c.score}
                  </span>
                </div>
                <p className="mt-2 text-xs text-ink-secondary">
                  {t("demo.strength")}: {c.strength}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  {t("demo.concern")}: {c.concern}
                </p>
                <blockquote className="mt-2 border-l-2 border-teal pl-2 text-xs text-ink-secondary">
                  “{c.quote}”
                </blockquote>
              </li>
              ),
            )}
          </ul>
        </div>
      )}
    </AppShell>
  );
}
