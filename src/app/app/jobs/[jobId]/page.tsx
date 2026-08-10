"use client";

import { use, useMemo, useState, type DragEvent } from "react";
import Link from "next/link";
import { useAction, useMutation, useQuery } from "convex/react";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { pickResumeFilesForBatch } from "@/lib/resumeUploadFilter";
import type { CandidateRow } from "@/lib/uiTypes";
import {
  bucketMustHaveStatus,
  summarizeMustHaveSignal,
} from "../../../../convex/lib/mustHaveSignal";

type Tab = "rubric" | "candidates" | "upload";

type Criterion = {
  id: string;
  name: string;
  description: string;
  weight: number;
  mustHave: boolean;
  anchors: string[];
};

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { t } = useI18n();
  const { jobId } = use(params);
  const jobPostingId = jobId as Id<"jobPostings">;
  const data = useQuery(api.jobs.get, { jobPostingId });
  const candidates = useQuery(api.screening.listByJob, { jobPostingId }) as
    | CandidateRow[]
    | undefined;
  const updateCriterion = useMutation(api.jobs.updateDraftCriterion);
  const confirmRubric = useMutation(api.jobs.confirmRubric);
  const setStatus = useMutation(api.jobs.setStatus);
  const deleteJob = useMutation(api.jobs.deleteJob);
  const startNewRubricVersion = useMutation(api.jobs.startNewRubricVersion);
  const generateRubric = useAction(api.rubricActions.generateForJob);
  const generateUploadUrl = useMutation(api.screening.generateUploadUrl);
  const claimUpload = useMutation(api.screening.claimUpload);
  const startBatch = useMutation(api.screening.startBatch);
  const cancelBatch = useMutation(api.screening.cancelBatch);
  const retryFailed = useMutation(api.screening.retryFailedResume);
  const deleteResume = useMutation(api.screening.deleteResume);
  const setHumanReview = useMutation(api.screening.setHumanReview);
  const csvExport = useQuery(api.exports.exportJobCsv, { jobPostingId });
  const runningBatchForJob = useQuery(api.screening.runningBatchForJob, {
    jobPostingId,
  });
  const runningBatchForAccount = useQuery(
    api.screening.runningBatchForAccount,
    {},
  );
  const runningBatch = runningBatchForJob ?? runningBatchForAccount;

  const [tab, setTab] = useState<Tab>("rubric");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useQuery(
    api.screening.getCandidate,
    selected ? { resumeFileId: selected as Id<"resumeFiles"> } : "skip",
  );

  // Prefer editable draft when a new version is in progress
  const rubric = data?.draftRubric ?? data?.confirmedRubric;
  const isDraft = Boolean(data?.draftRubric);
  const weightSum =
    rubric?.criteria.reduce((s: number, c: Criterion) => s + c.weight, 0) ?? 0;
  const confirmed = Boolean(data?.confirmedRubric);

  const clientRequestId = useMemo(
    () =>
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `batch_${Date.now()}`,
    // regenerate each mount of upload session — fine for now
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [jobId, uploading],
  );

  async function onConfirm() {
    if (!data?.draftRubric) return;
    if (data.draftRubric.generationStatus === "pending") {
      setError(t("job.confirmFail"));
      return;
    }
    if (Math.round(weightSum) !== 100) {
      setError(t("job.weights", { n: Math.round(weightSum) }));
      return;
    }
    setConfirming(true);
    setError(null);
    try {
      await confirmRubric({ rubricId: data.draftRubric._id });
      setMessage(t("job.confirmedMsg"));
      setTab("upload");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("job.confirmFail"));
    } finally {
      setConfirming(false);
    }
  }

  async function onRegenerate() {
    setError(null);
    setMessage(t("job.regenMsg"));
    try {
      if (confirmed && !data?.draftRubric) {
        await startNewRubricVersion({ jobPostingId });
      }
      const result = await generateRubric({ jobPostingId });
      if (result.ok) setMessage(t("job.regenDone"));
      else setError(result.error ?? t("job.regenFail"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("job.regenFail"));
    }
  }

  async function onNewRubricVersion() {
    setError(null);
    try {
      await startNewRubricVersion({ jobPostingId });
      setMessage(t("job.regenMsg"));
      const result = await generateRubric({ jobPostingId });
      if (result.ok) setMessage(t("job.regenDone"));
      else setError(result.error ?? t("job.regenFail"));
      setTab("rubric");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("job.regenFail"));
    }
  }

  async function onDeleteJob() {
    if (!data) return;
    const typed = window.prompt(t("job.deleteJobConfirm"));
    if (typed === null) return;
    setError(null);
    try {
      await deleteJob({ jobPostingId, confirmTitle: typed });
      window.location.href = "/app/jobs";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function filterResumeFiles(files: File[]): File[] | null {
    const picked = pickResumeFilesForBatch(
      files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
    );
    if (!picked.ok) {
      setError(t(picked.errorKey, picked.errorParams ?? {}));
      return null;
    }
    // Preserve original File objects in the same order
    const byKey = new Map(
      files.map((f) => [`${f.name}:${f.size}:${f.type}`, f]),
    );
    const out: File[] = [];
    for (const meta of picked.files) {
      const file = byKey.get(`${meta.name}:${meta.size}:${meta.type}`);
      if (file) out.push(file);
    }
    return out;
  }

  async function onUpload(files: FileList | File[] | null) {
    if (!files || (files as FileList).length === 0) return;
    if (runningBatch) {
      setError(t("job.waitBatch"));
      return;
    }
    const list = Array.from(files as ArrayLike<File>);
    const picked = filterResumeFiles(list);
    if (!picked) return;

    setUploading(true);
    // Keep validation errors from filterResumeFiles; clear only after accept
    setError(null);
    try {
      const uploaded: Array<{
        storageId: Id<"_storage">;
        fileName: string;
      }> = [];
      for (const file of picked) {
        const postUrl = await generateUploadUrl({});
        const result = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        });
        if (!result.ok) throw new Error(`Upload failed for ${file.name}`);
        const json = (await result.json()) as { storageId: Id<"_storage"> };
        await claimUpload({ storageId: json.storageId });
        uploaded.push({ storageId: json.storageId, fileName: file.name });
      }
      await startBatch({
        jobPostingId,
        clientRequestId,
        files: uploaded,
      });
      setMessage(t("job.started", { n: uploaded.length }));
      setTab("candidates");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("job.uploadFail"));
    } finally {
      setUploading(false);
    }
  }

  async function onDropFiles(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    if (uploading || runningBatch) {
      setError(t("job.waitBatch"));
      return;
    }

    const items = e.dataTransfer.items;
    if (items?.length) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const entry =
          typeof item.webkitGetAsEntry === "function"
            ? item.webkitGetAsEntry()
            : null;
        if (entry?.isDirectory) {
          setError(t("job.rejectFolder"));
          return;
        }
      }
    }

    const files = Array.from(e.dataTransfer.files ?? []);
    await onUpload(files);
  }

  return (
    <AppShell
      title={data?.job.title ?? "Job"}
      subtitle={t("job.subtitle")}
      actions={
        data ? (
          <>
            <button
              type="button"
              disabled={!csvExport?.csv}
              onClick={() => {
                if (!csvExport) return;
                const blob = new Blob([csvExport.csv], {
                  type: "text/csv;charset=utf-8",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = csvExport.fileName;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-ink disabled:opacity-50"
            >
              {t("job.downloadCsv")}
            </button>
            {runningBatch ? (
              <button
                type="button"
                onClick={() =>
                  void cancelBatch({ batchId: runningBatch._id }).then(
                    () => setMessage(t("job.cancelBatch")),
                    (err: unknown) =>
                      setError(
                        err instanceof Error ? err.message : "Cancel failed",
                      ),
                  )
                }
                className="rounded-md border border-danger/40 bg-surface px-3 py-2 text-sm font-medium text-danger"
              >
                {t("job.cancelBatch")}
                {` (${runningBatch.completedFiles}/${runningBatch.totalFiles})`}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() =>
                void setStatus({
                  jobPostingId: data.job._id,
                  status: data.job.status === "active" ? "archived" : "active",
                }).catch((err: unknown) =>
                  setError(err instanceof Error ? err.message : "Status failed"),
                )
              }
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-ink"
            >
              {data.job.status === "active"
                ? t("job.archive")
                : t("job.unarchive")}
            </button>
            <button
              type="button"
              onClick={() => void onDeleteJob()}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-ink-muted"
            >
              {t("job.deleteJob")}
            </button>
          </>
        ) : null
      }
    >
      {data === undefined ? (
        <p className="text-sm text-ink-secondary">{t("job.loading")}</p>
      ) : data === null ? (
        <div className="space-y-3 text-sm text-ink-secondary">
          <p>Job not found.</p>
          <Link href="/app/jobs" className="font-medium text-teal">
            {t("job.allJobs")}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <nav className="flex gap-4 text-sm font-medium">
            {(
              [
                ["rubric", t("job.rubric")],
                ["upload", t("job.upload")],
                ["candidates", t("job.candidates")],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={tab === id ? "text-teal" : "text-ink-muted"}
              >
                {label}
              </button>
            ))}
            <Link href="/app/jobs" className="text-ink-secondary">
              {t("job.allJobs")}
            </Link>
          </nav>

          {error ? <p className="text-sm text-danger">{error}</p> : null}
          {message ? <p className="text-sm text-teal">{message}</p> : null}

          {tab === "rubric" ? (
            <div className="space-y-6">
              <section className="rounded-lg border border-border bg-surface p-5">
                <h2 className="text-base font-semibold text-ink">
                  {t("job.jd")}
                </h2>
                <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-canvas p-3 text-xs leading-relaxed text-ink-secondary">
                  {data.jd?.rawText}
                </pre>
              </section>

              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      {t("job.scoringRubric")}
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      {data.draftRubric?.generationStatus === "pending"
                        ? t("jobsNew.generating")
                        : isDraft
                          ? t("job.draftEdit")
                          : t("job.confirmed")}
                      {" · "}
                      {t("job.weights", { n: Math.round(weightSum) })}
                    </p>
                    {data.draftRubric?.generationStatus === "failed" ? (
                      <p className="mt-1 text-xs text-warning">
                        {t("job.genFailed")}
                        {data.draftRubric.generationError
                          ? ` (${data.draftRubric.generationError})`
                          : ""}
                      </p>
                    ) : null}
                    {data.draftRubric?.warnings?.length ? (
                      <p className="mt-1 text-xs text-warning">
                        {data.draftRubric.warnings.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex gap-2">
                    {isDraft ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void onRegenerate()}
                          className="rounded-md border border-border px-3 py-2 text-sm font-medium text-ink"
                        >
                          {t("job.regen")}
                        </button>
                        <button
                          type="button"
                          disabled={
                            confirming ||
                            data.draftRubric?.generationStatus === "pending" ||
                            Math.round(weightSum) !== 100
                          }
                          onClick={() => void onConfirm()}
                          className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-hover disabled:opacity-50"
                        >
                          {t("job.confirm")}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void onNewRubricVersion()}
                        className="rounded-md border border-border px-3 py-2 text-sm font-medium text-ink"
                      >
                        {t("job.newRubricVersion")}
                      </button>
                    )}
                  </div>
                </div>

                <ul className="space-y-3">
                  {rubric?.criteria.map((c: Criterion) => (
                    <li
                      key={c.id}
                      className="rounded-lg border border-border bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        {isDraft && data.draftRubric ? (
                          <input
                            className="min-w-[12rem] flex-1 rounded border border-border bg-canvas px-2 py-1 text-sm font-medium text-ink"
                            defaultValue={c.name}
                            onBlur={(e) =>
                              void updateCriterion({
                                rubricId: data.draftRubric!._id,
                                criterionId: c.id,
                                name: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <div className="text-sm font-medium text-ink">
                            {c.name}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-ink-secondary">
                          {c.mustHave ? (
                            <span className="rounded bg-teal-soft px-2 py-0.5 font-medium text-teal">
                              {t("job.mustHave")}
                            </span>
                          ) : null}
                          {isDraft && data.draftRubric ? (
                            <label className="flex items-center gap-1">
                              {t("job.weight")}
                              <input
                                type="number"
                                min={0}
                                max={100}
                                defaultValue={c.weight}
                                className="w-16 rounded border border-border bg-canvas px-2 py-1 text-ink"
                                onBlur={(e) =>
                                  void updateCriterion({
                                    rubricId: data.draftRubric!._id,
                                    criterionId: c.id,
                                    weight: Number(e.target.value),
                                  })
                                }
                              />
                            </label>
                          ) : (
                            <span>{c.weight}%</span>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-ink-secondary">
                        {c.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}

          {tab === "upload" ? (
            <section className="rounded-lg border border-border bg-surface p-6">
              {!confirmed ? (
                <p className="text-sm text-ink-secondary">
                  {t("job.confirmFirst")}
                </p>
              ) : data.job.status !== "active" ? (
                <p className="text-sm text-ink-secondary">
                  {t("job.archivedNoUpload")}
                </p>
              ) : (
                <>
                  <h2 className="text-base font-semibold text-ink">
                    {t("job.uploadTitle")}
                  </h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    {t("job.uploadHint")}
                  </p>
                  {runningBatch ? (
                    <p className="mt-3 text-sm text-ink">
                      {t("job.batchProgress", {
                        done: runningBatch.completedFiles,
                        total: runningBatch.totalFiles,
                      })}
                    </p>
                  ) : null}
                  <label
                    onDragEnter={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!uploading && !runningBatch) setDragOver(true);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!uploading && !runningBatch) setDragOver(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOver(false);
                    }}
                    onDrop={(e) => void onDropFiles(e)}
                    className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 ${
                      dragOver
                        ? "border-teal bg-teal-soft/40"
                        : "border-border bg-canvas"
                    } ${uploading || runningBatch ? "opacity-60" : ""}`}
                  >
                    <span className="text-sm font-medium text-ink">
                      {uploading
                        ? t("job.uploading")
                        : dragOver
                          ? t("job.dropActive")
                          : t("job.drop")}
                    </span>
                    <span className="mt-2 text-xs text-ink-muted">
                      {t("job.uploadHint")}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      multiple
                      disabled={uploading || Boolean(runningBatch)}
                      className="sr-only"
                      onChange={(e) => {
                        void onUpload(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </>
              )}
            </section>
          ) : null}

          {tab === "candidates" ? (
            <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
              <section className="overflow-hidden rounded-lg border border-border bg-surface">
                <div className="grid grid-cols-12 gap-2 bg-subtle px-4 py-2 text-[11px] font-medium text-ink-muted">
                  <div className="col-span-3">{t("job.colFile")}</div>
                  <div className="col-span-2">{t("job.colStatus")}</div>
                  <div className="col-span-2">{t("job.colScore")}</div>
                  <div className="col-span-3">{t("job.colMustHave")}</div>
                  <div className="col-span-2">{t("job.colReview")}</div>
                </div>
                {!candidates?.length ? (
                  <div className="px-4 py-8 text-sm text-ink-secondary">
                    {t("job.noResumes")}
                  </div>
                ) : (
                  candidates.map((row: CandidateRow) => (
                    <button
                      key={row._id}
                      type="button"
                      onClick={() => setSelected(row._id)}
                      className={`grid w-full grid-cols-12 gap-2 border-t border-border px-4 py-3 text-left text-sm hover:bg-canvas/80 ${
                        selected === row._id ? "bg-teal-soft/40" : ""
                      }`}
                    >
                      <div className="col-span-3 truncate font-medium text-ink">
                        {row.fileName}
                      </div>
                      <div className="col-span-2 text-ink-secondary">
                        {row.status}
                      </div>
                      <div className="col-span-2 tabular-nums text-ink">
                        {row.totalScore ?? "—"}
                      </div>
                      <div className="col-span-3 text-xs text-ink-secondary">
                        {row.mustHaveSignal == null
                          ? "—"
                          : row.mustHaveSignal.totalMustHave === 0
                            ? t("job.mustHaveSignalNone")
                            : t("job.mustHaveSignal", {
                                ok: row.mustHaveSignal.ok,
                                look: row.mustHaveSignal.needsLook,
                                risk: row.mustHaveSignal.highRisk,
                              })}
                      </div>
                      <div className="col-span-2">
                        <select
                          className="w-full rounded border border-border bg-canvas px-2 py-1 text-xs"
                          value={row.humanReview}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            void setHumanReview({
                              resumeFileId: row._id as Id<"resumeFiles">,
                              status: e.target.value as
                                | "unreviewed"
                                | "needs_further_review"
                                | "advance"
                                | "do_not_proceed",
                            })
                          }
                        >
                          <option value="unreviewed">
                            {t("review.unreviewed")}
                          </option>
                          <option value="needs_further_review">
                            {t("review.needs_further_review")}
                          </option>
                          <option value="advance">{t("review.advance")}</option>
                          <option value="do_not_proceed">
                            {t("review.do_not_proceed")}
                          </option>
                        </select>
                      </div>
                    </button>
                  ))
                )}
              </section>

              <aside className="rounded-lg border border-border bg-surface p-4">
                {!detail ? (
                  <p className="text-sm text-ink-secondary">
                    {t("job.selectCandidate")}
                  </p>
                ) : (
                  <div className="space-y-3 text-sm">
                    <h3 className="font-semibold text-ink">
                      {detail.resume.fileName}
                    </h3>
                    {detail.result ? (
                      <>
                        <div className="text-2xl font-semibold tabular-nums text-ink">
                          {detail.result.totalScore}
                        </div>
                        <p className="text-xs text-ink-muted">
                          {t("job.evidence", {
                            n: detail.result.evidenceCoverage,
                          })}
                        </p>
                        {(() => {
                          const signal = summarizeMustHaveSignal(
                            (detail.rubric?.criteria ?? []).map(
                              (c: Criterion) => ({
                                id: c.id,
                                mustHave: c.mustHave,
                              }),
                            ),
                            detail.result.criteria,
                          );
                          if (signal.totalMustHave === 0) {
                            return (
                              <p className="text-xs text-ink-muted">
                                {t("job.mustHaveSignalNone")}
                              </p>
                            );
                          }
                          return (
                            <div className="rounded border border-border bg-subtle/60 p-2">
                              <div className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                                {t("job.mustHaveOverview")}
                              </div>
                              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                <span className="rounded bg-teal-soft px-2 py-0.5 text-teal">
                                  {t("job.mustHaveOk")}: {signal.ok}
                                </span>
                                <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-900">
                                  {t("job.mustHaveNeedsLook")}:{" "}
                                  {signal.needsLook}
                                </span>
                                <span className="rounded bg-red-100 px-2 py-0.5 text-red-800">
                                  {t("job.mustHaveHighRisk")}: {signal.highRisk}
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                        <ul className="space-y-3">
                          {detail.result.criteria.map(
                            (c: {
                              criterionId: string;
                              rating: number;
                              mustHaveStatus: string;
                              rationale: string;
                              quotes: string[];
                            }) => {
                            const meta = detail.rubric?.criteria.find(
                              (x: Criterion) => x.id === c.criterionId,
                            );
                            const bucket = bucketMustHaveStatus(
                              c.mustHaveStatus,
                            );
                            const statusLabel = t(
                              `job.mustHaveStatus.${bucket}`,
                            );
                            return (
                              <li
                                key={c.criterionId}
                                className="rounded border border-border p-2"
                              >
                                <div className="flex justify-between gap-2">
                                  <span className="font-medium text-ink">
                                    {meta?.name ?? c.criterionId}
                                    {meta?.mustHave ? (
                                      <span className="ml-1 text-[10px] font-normal text-ink-muted">
                                        ({t("job.mustHave")})
                                      </span>
                                    ) : null}
                                  </span>
                                  <span className="tabular-nums">
                                    {c.rating}/4
                                  </span>
                                </div>
                                {meta?.mustHave ? (
                                  <p
                                    className={`mt-1 text-[11px] font-medium ${
                                      bucket === "ok"
                                        ? "text-teal"
                                        : bucket === "high_risk"
                                          ? "text-red-700"
                                          : "text-amber-800"
                                    }`}
                                  >
                                    {statusLabel}
                                  </p>
                                ) : null}
                                <p className="mt-1 text-xs text-ink-secondary">
                                  {c.rationale}
                                </p>
                                {c.quotes.map((q: string) => (
                                  <blockquote
                                    key={q}
                                    className="mt-1 border-l-2 border-teal pl-2 text-xs text-ink-secondary"
                                  >
                                    “{q}”
                                  </blockquote>
                                ))}
                              </li>
                            );
                          },
                          )}
                        </ul>
                      </>
                    ) : (
                      <p className="text-ink-secondary">
                        {detail.resume.errorMessage ??
                          `Status: ${detail.resume.status}`}
                      </p>
                    )}
                    {detail.fileUrl ? (
                      <a
                        href={detail.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-teal"
                      >
                        {t("job.openFile")}
                      </a>
                    ) : null}
                    <div className="flex flex-wrap gap-2 pt-2">
                      {detail.resume.status === "failed" ? (
                        <button
                          type="button"
                          className="rounded-md bg-teal px-3 py-1.5 text-xs font-medium text-white"
                          onClick={() =>
                            void retryFailed({
                              resumeFileId: detail.resume._id,
                            }).then(
                              () => setMessage(t("job.retry")),
                              (err: unknown) =>
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Retry failed",
                                ),
                            )
                          }
                        >
                          {t("job.retry")} ({t("job.retryHint")})
                        </button>
                      ) : null}
                      {detail.resume.status !== "uploaded" &&
                      detail.resume.status !== "parsing" &&
                      detail.resume.status !== "parsed" &&
                      detail.resume.status !== "scoring" ? (
                        <button
                          type="button"
                          className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-ink-muted"
                          onClick={() => {
                            if (!window.confirm(t("job.deleteResume"))) return;
                            void deleteResume({
                              resumeFileId: detail.resume._id,
                            }).then(
                              () => {
                                setSelected(null);
                                setMessage(t("job.deleteResume"));
                              },
                              (err: unknown) =>
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Delete failed",
                                ),
                            );
                          }}
                        >
                          {t("job.deleteResume")}
                        </button>
                      ) : null}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
