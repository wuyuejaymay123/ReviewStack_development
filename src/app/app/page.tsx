"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { AttentionItem, RecentJob } from "@/lib/uiTypes";

export default function OverviewPage() {
  const { t } = useI18n();
  const summary = useQuery(api.overview.summary);
  const account = useQuery(api.accounts.current);
  const demo = useQuery(api.demo.workspace);

  function formatRelative(ts: number) {
    const diff = Date.now() - ts;
    const hours = Math.round(diff / 3_600_000);
    if (hours < 1) return t("overview.updatedJustNow");
    if (hours < 24) return t("overview.updatedHours", { n: hours });
    const days = Math.round(hours / 24);
    return t("overview.updatedDays", { n: days });
  }

  const analysesLabel =
    account?.account.subscriptionStatus === "trial"
      ? t("overview.trialLeft", { n: account.account.analysesRemaining })
      : t("overview.analysesLeftCount", {
          n: account?.account.analysesRemaining ?? "—",
        });

  return (
    <AppShell
      title={t("overview.title")}
      subtitle={t("overview.subtitle")}
      actions={
        <>
          <div className="rounded-md bg-subtle px-3 py-2 text-left">
            <div className="text-[11px] text-ink-muted">
              {t("overview.analysesLeft")}
            </div>
            <div className="text-sm font-semibold text-ink">{analysesLabel}</div>
          </div>
          {summary?.runningBatch ? (
            <div className="flex items-center gap-2 rounded-md bg-teal-soft px-3 py-2.5 text-xs font-medium text-teal">
              <span className="h-2 w-2 rounded-full bg-teal" />
              {t("overview.batchRunning")}
            </div>
          ) : null}
          <Link
            href="/app/jobs/new"
            className="rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-hover"
          >
            {t("overview.createJob")}
          </Link>
        </>
      }
    >
      {!summary ? (
        <p className="text-sm text-ink-secondary">{t("overview.loading")}</p>
      ) : (
        <div className="space-y-7">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">
                {t("overview.attention")}
              </h2>
              <span className="text-xs font-medium text-ink-muted">
                {t("overview.items", { n: summary.attention.length })}
              </span>
            </div>
            {summary.attention.length === 0 ? (
              <div className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-ink-secondary">
                {t("overview.caughtUp")}
                {demo?.showEmptyCta ? (
                  <span className="mt-2 block">
                    {t("overview.demoCta")}{" "}
                    <Link href="/app/demo" className="font-medium text-teal">
                      {t("overview.demoLink")}
                    </Link>{" "}
                    {t("overview.demoNote")}
                  </span>
                ) : null}
              </div>
            ) : (
              <ul className="space-y-2">
                {summary.attention.map((item: AttentionItem) => (
                  <li key={`${item.kind}-${item.jobId}`}>
                    <Link
                      href={`/app/jobs/${item.jobId}`}
                      className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface px-4 py-3.5 hover:border-teal/40"
                    >
                      <div>
                        <div className="text-sm font-medium text-ink">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs text-ink-secondary">
                          {item.detail}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-teal-soft px-2 py-0.5 text-xs font-medium text-teal">
                          {item.kind === "failed"
                            ? t("overview.failed")
                            : item.kind === "rubric"
                              ? t("overview.ready")
                              : t("overview.needsReview")}
                        </span>
                        <span className="text-sm font-medium text-teal">
                          {t("common.review")}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="grid gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-border bg-surface p-4 md:col-span-1">
              <div className="text-xs font-medium text-ink-muted">
                {t("overview.inProgress")}
              </div>
              {summary.runningBatch ? (
                <>
                  <div className="mt-2 text-xs text-ink-secondary">
                    {t("overview.batchInProgress")}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-teal"
                      style={{
                        width: `${Math.min(
                          100,
                          (summary.runningBatch.completed /
                            Math.max(1, summary.runningBatch.total)) *
                            100,
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="mt-2 text-xs font-medium text-ink">
                    {summary.runningBatch.completed} /{" "}
                    {summary.runningBatch.total}
                  </div>
                </>
              ) : (
                <div className="mt-3 text-sm text-ink-secondary">
                  {t("overview.noBatch")}
                </div>
              )}
            </div>
            <Metric
              label={t("overview.unreviewed")}
              value={String(summary.unreviewed)}
              hint={t("overview.acrossActive")}
            />
            <Metric
              label={t("overview.failedFiles")}
              value={String(summary.failedFiles)}
              hint={t("overview.needsRetry")}
            />
            <Metric
              label={t("overview.activeJobs")}
              value={String(summary.activeJobCount)}
              hint={t("overview.noJobCap")}
            />
          </section>

          <section className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="flex items-center justify-between px-4 py-3.5">
              <h2 className="text-base font-semibold text-ink">
                {t("overview.recentJobs")}
              </h2>
              <Link
                href="/app/jobs"
                className="rounded-md border border-border px-3 py-1.5 text-[13px] font-medium text-ink"
              >
                {t("common.viewAll")}
              </Link>
            </div>
            <div className="grid grid-cols-12 gap-2 bg-subtle px-4 py-2 text-[11px] font-medium text-ink-muted">
              <div className="col-span-4">{t("overview.colJob")}</div>
              <div className="col-span-2">{t("overview.colStatus")}</div>
              <div className="col-span-2">{t("overview.colUnreviewed")}</div>
              <div className="col-span-2">{t("overview.colResumes")}</div>
              <div className="col-span-2">{t("overview.colUpdated")}</div>
            </div>
            {summary.recentJobs.length === 0 ? (
              <div className="px-4 py-8 text-sm text-ink-secondary">
                {t("overview.noJobs")}{" "}
                <Link href="/app/jobs/new" className="font-medium text-teal">
                  {t("overview.createFirst")}
                </Link>
                {" · "}
                <Link href="/app/demo" className="font-medium text-teal">
                  {t("overview.viewDemo")}
                </Link>
              </div>
            ) : (
              summary.recentJobs.map((job: RecentJob) => (
                <Link
                  key={job.id}
                  href={`/app/jobs/${job.id}`}
                  className="grid grid-cols-12 gap-2 border-t border-border px-4 py-3.5 text-sm hover:bg-canvas/80"
                >
                  <div className="col-span-4 font-medium text-ink">
                    {job.title}
                  </div>
                  <div className="col-span-2">
                    <span className="rounded bg-subtle px-2 py-0.5 text-xs font-medium text-ink-secondary">
                      {t("common.active")}
                    </span>
                  </div>
                  <div className="col-span-2 text-ink">
                    {t("overview.unreviewedCount", { n: job.unreviewed })}
                  </div>
                  <div className="col-span-2 text-ink-secondary">
                    {t("overview.resumesCount", { n: job.resumeCount })}
                  </div>
                  <div className="col-span-2 text-ink-muted">
                    {formatRelative(job.updatedAt)}
                  </div>
                </Link>
              ))
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="text-xs font-medium text-ink-muted">{label}</div>
      <div className="mt-1 text-[22px] font-semibold text-ink">{value}</div>
      <div className="mt-1 text-[11px] text-ink-secondary">{hint}</div>
    </div>
  );
}
