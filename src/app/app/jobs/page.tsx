"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { JobListItem } from "@/lib/uiTypes";

export default function JobsPage() {
  const { t, locale } = useI18n();
  const [showArchived, setShowArchived] = useState(false);
  const jobs = useQuery(
    api.jobs.list,
    showArchived ? {} : { status: "active" },
  ) as JobListItem[] | undefined;
  const visible = showArchived
    ? jobs
    : jobs?.filter((j) => j.status === "active");

  return (
    <AppShell
      title={t("jobs.title")}
      subtitle={t("jobs.subtitle")}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-ink"
          >
            {showArchived ? t("job.hideArchived") : t("job.showArchived")}
          </button>
          <Link
            href="/app/jobs/new"
            className="rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            {t("jobs.create")}
          </Link>
        </div>
      }
    >
      {!visible ? (
        <p className="text-sm text-ink-secondary">{t("jobs.loading")}</p>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm text-ink-secondary">{t("jobs.empty")}</p>
          <Link
            href="/app/jobs/new"
            className="mt-4 inline-block text-sm font-medium text-teal"
          >
            {t("overview.createFirst")}
          </Link>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-lg border border-border bg-surface">
          {visible.map((job: JobListItem) => (
            <li key={job._id} className="border-b border-border last:border-0">
              <Link
                href={`/app/jobs/${job._id}`}
                className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-canvas/80"
              >
                <div>
                  <div className="font-medium text-ink">
                    {job.title}
                    {job.status === "archived" ? (
                      <span className="ml-2 text-xs font-normal text-ink-muted">
                        ({t("job.archived")})
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs text-ink-secondary">
                    {job.hasConfirmedRubric
                      ? locale === "zh"
                        ? "评分标准已确认"
                        : "Rubric confirmed"
                      : locale === "zh"
                        ? "评分标准草稿 — 确认后可分析"
                        : "Rubric draft — confirm to analyze"}{" "}
                    · {t("overview.resumesCount", { n: job.resumeCount })} ·{" "}
                    {t("overview.unreviewedCount", { n: job.unreviewedCount })}
                  </div>
                </div>
                <span className="text-sm font-medium text-teal">
                  {locale === "zh" ? "打开 →" : "Open →"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
