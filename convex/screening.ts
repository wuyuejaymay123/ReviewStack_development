import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  accountCanWrite,
  assertAccountOwnsJob,
  requireIdentity,
} from "./lib/auth";
import {
  releaseOneAnalysis,
  remainingAnalyses,
  reserveAnalyses,
  settleOneAnalysis,
  type QuotaSource,
} from "./lib/quota";
import { summarizeMustHaveSignal } from "./lib/mustHaveSignal";
import { assertWritesEnabled } from "./lib/platform";
import { claimOutcomeForExistingOwner } from "./lib/contentHashClaim";
import { scoredCriteriaComplete } from "./lib/scoring";
import {
  cancelShouldReleaseQuota,
  isResumeQuotaFinalized,
  quotaActionForResumeTerminal,
} from "./lib/quotaLifecycle";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

async function releaseHashClaimForResume(
  ctx: MutationCtx,
  resume: Doc<"resumeFiles">,
) {
  if (!resume.contentHash || resume.contentHash === "pending") return;
  const claims = await ctx.db
    .query("contentHashClaims")
    .withIndex("by_job_and_hash", (q) =>
      q
        .eq("jobPostingId", resume.jobPostingId)
        .eq("contentHash", resume.contentHash),
    )
    .collect();
  for (const c of claims) {
    if (c.resumeFileId === resume._id) {
      await ctx.db.delete(c._id);
    }
  }
}

const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_FILES = 100;
const MAX_CONCURRENT = 5;
const BATCH_STALE_MS = 45 * 60 * 1000;

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);
    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

/** Bind an uploaded storage blob to the caller's Account before startBatch. */
export const claimUpload = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);
    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }
    const existing = await ctx.db
      .query("uploadClaims")
      .withIndex("by_storage", (q) => q.eq("storageId", args.storageId))
      .unique();
    if (existing) {
      if (existing.accountId !== account._id) {
        throw new Error("File belongs to another account");
      }
      return { ok: true as const };
    }
    await ctx.db.insert("uploadClaims", {
      accountId: account._id,
      storageId: args.storageId,
      createdAt: Date.now(),
    });
    return { ok: true as const };
  },
});

export const listByJob = query({
  args: { jobPostingId: v.id("jobPostings") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    await assertAccountOwnsJob(ctx, account._id, args.jobPostingId);

    const resumes = await ctx.db
      .query("resumeFiles")
      .withIndex("by_job", (q) => q.eq("jobPostingId", args.jobPostingId))
      .collect();

    const rubricCache = new Map<
      string,
      { id: string; mustHave: boolean }[] | null
    >();

    const rows = await Promise.all(
      resumes.map(async (r) => {
        const result = await ctx.db
          .query("analysisResults")
          .withIndex("by_resume", (q) => q.eq("resumeFileId", r._id))
          .order("desc")
          .first();

        let mustHaveSignal = null;
        if (result) {
          const cacheKey = result.scoringRubricVersionId;
          let criteria = rubricCache.get(cacheKey);
          if (criteria === undefined) {
            const rubric = await ctx.db.get(result.scoringRubricVersionId);
            criteria = rubric?.criteria.map((c) => ({
              id: c.id,
              mustHave: c.mustHave,
            })) ?? null;
            rubricCache.set(cacheKey, criteria);
          }
          if (criteria) {
            mustHaveSignal = summarizeMustHaveSignal(criteria, result.criteria);
          }
        }

        return {
          ...r,
          totalScore: result?.totalScore,
          strengthsCount: result?.strengths.length ?? 0,
          concernsCount: result?.concerns.length ?? 0,
          evidenceCoverage: result?.evidenceCoverage,
          analysisResultId: result?._id,
          mustHaveSignal,
        };
      }),
    );

    return rows.sort((a, b) => a.uploadedAt - b.uploadedAt);
  },
});

export const getCandidate = query({
  args: { resumeFileId: v.id("resumeFiles") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || resume.accountId !== account._id) {
      throw new Error("Resume not found");
    }
    const result = await ctx.db
      .query("analysisResults")
      .withIndex("by_resume", (q) => q.eq("resumeFileId", resume._id))
      .order("desc")
      .first();
    const rubric = result
      ? await ctx.db.get(result.scoringRubricVersionId)
      : null;
    const textUrl = resume.extractedTextStorageId
      ? await ctx.storage.getUrl(resume.extractedTextStorageId)
      : null;
    const fileUrl = resume.storageId
      ? await ctx.storage.getUrl(resume.storageId)
      : null;

    return { resume, result, rubric, textUrl, fileUrl, extractedText: null };
  },
});

export const setHumanReview = mutation({
  args: {
    resumeFileId: v.id("resumeFiles"),
    status: v.union(
      v.literal("unreviewed"),
      v.literal("needs_further_review"),
      v.literal("advance"),
      v.literal("do_not_proceed"),
    ),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || resume.accountId !== account._id) {
      throw new Error("Resume not found");
    }
    await ctx.db.patch(resume._id, { humanReview: args.status });
  },
});

export const startBatch = mutation({
  args: {
    jobPostingId: v.id("jobPostings"),
    clientRequestId: v.string(),
    files: v.array(
      v.object({
        storageId: v.id("_storage"),
        fileName: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);
    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }

    const job = await assertAccountOwnsJob(
      ctx,
      account._id,
      args.jobPostingId,
    );
    if (job.status !== "active") {
      throw new Error("Archived jobs cannot accept uploads");
    }

    const rubric = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "confirmed"),
      )
      .order("desc")
      .first();
    if (!rubric) {
      throw new Error("Confirm a scoring rubric before uploading");
    }

    const inFlight = await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "running"),
      )
      .first();
    const queued = await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "queued"),
      )
      .first();
    if (inFlight || queued) {
      throw new Error("Another batch is already in progress");
    }

    if (args.files.length === 0 || args.files.length > MAX_FILES) {
      throw new Error(`Batch must contain 1–${MAX_FILES} files`);
    }

    const existing = await ctx.db
      .query("batches")
      .withIndex("by_client_request", (q) =>
        q
          .eq("accountId", account._id)
          .eq("clientRequestId", args.clientRequestId),
      )
      .unique();
    if (existing) {
      if (existing.status === "completed" || existing.status === "canceled") {
        throw new Error(
          "This upload request was already finished; start a new batch",
        );
      }
      return { batchId: existing._id };
    }

    // Verify each storage blob is claimed by this Account
    for (const file of args.files) {
      const claim = await ctx.db
        .query("uploadClaims")
        .withIndex("by_storage", (q) => q.eq("storageId", file.storageId))
        .unique();
      if (!claim || claim.accountId !== account._id) {
        throw new Error("Upload not registered for this account");
      }
      const linked = await ctx.db
        .query("resumeFiles")
        .withIndex("by_storage", (q) => q.eq("storageId", file.storageId))
        .first();
      if (linked) {
        throw new Error("File already attached to a resume");
      }
    }

    const need = args.files.length;
    if (remainingAnalyses(account) < need) {
      throw new Error(
        `Need ${need} analyses; ${remainingAnalyses(account)} remaining`,
      );
    }

    const batchId = await ctx.db.insert("batches", {
      accountId: account._id,
      jobPostingId: job._id,
      scoringRubricVersionId: rubric._id,
      status: "queued",
      totalFiles: args.files.length,
      completedFiles: 0,
      failedFiles: 0,
      skippedDuplicates: 0,
      reservedAnalyses: need,
      settledAnalyses: 0,
      clientRequestId: args.clientRequestId,
      createdAt: now,
    });

    const { sources } = await reserveAnalyses(ctx, account, need, batchId);

    const resumeIds = [];
    for (let i = 0; i < args.files.length; i++) {
      const file = args.files[i];
      const resumeId = await ctx.db.insert("resumeFiles", {
        accountId: account._id,
        jobPostingId: job._id,
        batchId,
        fileName: file.fileName,
        contentHash: "pending",
        storageId: file.storageId,
        status: "uploaded",
        quotaSource: sources[i] as QuotaSource,
        humanReview: "unreviewed",
        uploadedAt: now,
        expiresAt: now + RETENTION_MS,
      });
      resumeIds.push(resumeId);
    }

    await ctx.db.patch(batchId, { status: "running" });
    await ctx.db.patch(job._id, { updatedAt: now });

    for (const id of resumeIds.slice(0, MAX_CONCURRENT)) {
      await ctx.scheduler.runAfter(0, internal.screeningActions.processResume, {
        resumeFileId: id,
      });
    }

    return { batchId };
  },
});

export const runningBatchForJob = query({
  args: { jobPostingId: v.id("jobPostings") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    await assertAccountOwnsJob(ctx, account._id, args.jobPostingId);
    const running = await ctx.db
      .query("batches")
      .withIndex("by_job", (q) => q.eq("jobPostingId", args.jobPostingId))
      .collect();
    return (
      running.find(
        (b) =>
          b.accountId === account._id &&
          (b.status === "running" || b.status === "queued"),
      ) ?? null
    );
  },
});

/** Account-level in-progress batch (server allows only one at a time). */
export const runningBatchForAccount = query({
  args: {},
  handler: async (ctx) => {
    const { account } = await requireIdentity(ctx);
    const running = await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "running"),
      )
      .first();
    if (running) return running;
    return await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "queued"),
      )
      .first();
  },
});

export const cancelBatch = mutation({
  args: { batchId: v.id("batches") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const batch = await ctx.db.get(args.batchId);
    if (!batch || batch.accountId !== account._id) {
      throw new Error("Batch not found");
    }
    if (batch.status !== "running" && batch.status !== "queued") {
      return;
    }

    const resumes = await ctx.db
      .query("resumeFiles")
      .withIndex("by_batch", (q) => q.eq("batchId", batch._id))
      .collect();

    let released = 0;
    for (const r of resumes) {
      if (
        r.status === "uploaded" ||
        r.status === "parsing" ||
        r.status === "parsed" ||
        r.status === "scoring"
      ) {
        await ctx.db.patch(r._id, {
          status: "canceled",
          errorMessage: "Batch canceled",
        });
        await releaseHashClaimForResume(ctx, {
          ...r,
          status: "canceled",
        });
        // In-flight parsing/scoring may still finish AI — defer quota to terminal.
        // Only refund immediately when work never started.
        if (cancelShouldReleaseQuota(r.status)) {
          const source: QuotaSource =
            r.quotaSource ??
            (account.subscriptionStatus === "trial" ? "trial" : "monthly");
          await releaseOneAnalysis(
            ctx,
            account._id,
            batch._id,
            r._id,
            source,
          );
          released += 1;
        }
      }
    }

    await ctx.db.patch(batch._id, {
      status: "canceled",
      completedAt: Date.now(),
      reservedAnalyses: Math.max(0, batch.reservedAnalyses - released),
    });
  },
});

/**
 * Atomically claim contentHash for a Resume File.
 * Patches the job first so concurrent claims OCC-retry and see each other.
 */
export const claimContentHash = internalMutation({
  args: {
    resumeFileId: v.id("resumeFiles"),
    contentHash: v.string(),
  },
  handler: async (ctx, args) => {
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume) return { outcome: "missing" as const };
    if (resume.status === "canceled") {
      return { outcome: "canceled" as const };
    }
    if (
      resume.status === "scored" ||
      resume.status === "duplicate" ||
      resume.status === "failed"
    ) {
      return { outcome: "already_terminal" as const };
    }

    // Serialize all hash claims for this job via OCC on the job document
    await ctx.db.patch(resume.jobPostingId, { updatedAt: Date.now() });

    const existingClaim = await ctx.db
      .query("contentHashClaims")
      .withIndex("by_job_and_hash", (q) =>
        q
          .eq("jobPostingId", resume.jobPostingId)
          .eq("contentHash", args.contentHash),
      )
      .unique();
    if (existingClaim) {
      const owner = await ctx.db.get(existingClaim.resumeFileId);
      const outcome = claimOutcomeForExistingOwner({
        existingResumeId: existingClaim.resumeFileId,
        claimantResumeId: resume._id,
        ownerStatus: owner?.status ?? null,
      });
      if (outcome === "idempotent") {
        await ctx.db.patch(resume._id, {
          contentHash: args.contentHash,
          hashClaimedAt: Date.now(),
        });
        return { outcome: "claimed" as const };
      }
      if (outcome === "duplicate") {
        return { outcome: "duplicate" as const };
      }
      // Terminal owner — free the hash for reclaim
      await ctx.db.delete(existingClaim._id);
    }

    const matches = await ctx.db
      .query("resumeFiles")
      .withIndex("by_job_and_hash", (q) =>
        q
          .eq("jobPostingId", resume.jobPostingId)
          .eq("contentHash", args.contentHash),
      )
      .collect();
    const other = matches.find(
      (m) =>
        m._id !== resume._id &&
        m.status !== "failed" &&
        m.status !== "canceled" &&
        m.status !== "duplicate" &&
        m.contentHash !== "pending",
    );
    if (other) {
      return { outcome: "duplicate" as const };
    }

    await ctx.db.insert("contentHashClaims", {
      jobPostingId: resume.jobPostingId,
      contentHash: args.contentHash,
      resumeFileId: resume._id,
      createdAt: Date.now(),
    });
    await ctx.db.patch(resume._id, {
      contentHash: args.contentHash,
      hashClaimedAt: Date.now(),
    });
    return { outcome: "claimed" as const };
  },
});

export const onResumeTerminal = internalMutation({
  args: {
    resumeFileId: v.id("resumeFiles"),
    outcome: v.union(
      v.literal("scored"),
      v.literal("failed"),
      v.literal("duplicate"),
    ),
    errorMessage: v.optional(v.string()),
    contentHash: v.optional(v.string()),
    pageCount: v.optional(v.number()),
    /** Paid OCR and/or scoring completion succeeded in this run (ADR 0004). */
    billableProviderSucceeded: v.optional(v.boolean()),
    extractedTextStorageId: v.optional(v.id("_storage")),
    result: v.optional(
      v.object({
        modelPolicyVersion: v.string(),
        totalScore: v.number(),
        criteria: v.array(
          v.object({
            criterionId: v.string(),
            rating: v.number(),
            mustHaveStatus: v.union(
              v.literal("clear_evidence"),
              v.literal("not_found"),
              v.literal("ambiguous"),
              v.literal("clear_mismatch"),
              v.literal("not_applicable"),
            ),
            quotes: v.array(v.string()),
            rationale: v.string(),
          }),
        ),
        strengths: v.array(v.string()),
        concerns: v.array(v.string()),
        evidenceCoverage: v.union(
          v.literal("complete"),
          v.literal("partial"),
          v.literal("limited"),
        ),
        missingItems: v.array(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || !resume.batchId) return;
    // scored/failed/duplicate are final. canceled may still receive in-flight AI.
    if (isResumeQuotaFinalized(resume.status)) {
      return;
    }

    const batch = await ctx.db.get(resume.batchId);
    if (!batch) return;
    const account = await ctx.db.get(resume.accountId);
    if (!account) return;

    const source: QuotaSource =
      resume.quotaSource ??
      (account.subscriptionStatus === "trial" ? "trial" : "monthly");
    const billable = Boolean(args.billableProviderSucceeded);

    async function applyQuota(action: "settle" | "release" | "noop") {
      if (action === "settle") {
        const did = await settleOneAnalysis(
          ctx,
          account!._id,
          batch!._id,
          resume!._id,
          source,
        );
        if (did) {
          await ctx.db.patch(resume!._id, { quotaConsumed: true });
        }
      } else if (action === "release") {
        await releaseOneAnalysis(
          ctx,
          account!._id,
          batch!._id,
          resume!._id,
          source,
        );
      }
    }

    if (args.outcome === "duplicate") {
      await ctx.db.patch(resume._id, {
        status: "duplicate",
        contentHash: args.contentHash ?? resume.contentHash,
        errorMessage: "Duplicate of an existing resume in this job",
      });
      await applyQuota(
        quotaActionForResumeTerminal({
          outcome: "duplicate",
          scoredComplete: false,
          resumeAlreadyFinalized: false,
          billableProviderSucceeded: billable,
        }),
      );
      const b = await ctx.db.get(batch._id);
      if (b) {
        await ctx.db.patch(batch._id, {
          skippedDuplicates: b.skippedDuplicates + 1,
          completedFiles: b.completedFiles + 1,
        });
      }
    } else if (args.outcome === "failed") {
      const nextStatus =
        resume.status === "canceled" || batch.status === "canceled"
          ? ("canceled" as const)
          : ("failed" as const);
      const action = quotaActionForResumeTerminal({
        outcome: "failed",
        scoredComplete: false,
        resumeAlreadyFinalized: false,
        billableProviderSucceeded: billable,
      });
      const baseMsg = args.errorMessage ?? "Processing failed";
      const errorMessage =
        action === "settle" && nextStatus === "failed"
          ? `${baseMsg} (This attempt used 1 analysis.)`
          : baseMsg;
      await ctx.db.patch(resume._id, {
        status: nextStatus,
        errorMessage,
        contentHash: args.contentHash ?? resume.contentHash,
        pageCount: args.pageCount,
      });
      await releaseHashClaimForResume(ctx, {
        ...resume,
        contentHash: args.contentHash ?? resume.contentHash,
        status: nextStatus,
      });
      await applyQuota(action);
      const b = await ctx.db.get(batch._id);
      if (b && nextStatus === "failed") {
        await ctx.db.patch(batch._id, {
          failedFiles: b.failedFiles + 1,
          completedFiles: b.completedFiles + 1,
        });
      } else if (b && nextStatus === "canceled") {
        await ctx.db.patch(batch._id, {
          completedFiles: b.completedFiles + 1,
        });
      }
    } else if (args.outcome === "scored" && args.result) {
      // Validate criterion ids against rubric
      const rubric = await ctx.db.get(batch.scoringRubricVersionId);
      const allowed = new Set(rubric?.criteria.map((c) => c.id) ?? []);
      const criteria = args.result.criteria.filter((c) =>
        allowed.has(c.criterionId),
      );
      const rubricIds = rubric?.criteria.map((c) => c.id) ?? [];
      const complete = scoredCriteriaComplete(
        rubricIds,
        criteria.map((c) => c.criterionId),
      );
      const action = quotaActionForResumeTerminal({
        outcome: "scored",
        scoredComplete: complete,
        resumeAlreadyFinalized: false,
        // Model response already received when we have a result payload.
        billableProviderSucceeded: true,
      });

      if (!complete) {
        const nextStatus =
          resume.status === "canceled" || batch.status === "canceled"
            ? ("canceled" as const)
            : ("failed" as const);
        const errorMessage =
          action === "settle" && nextStatus === "failed"
            ? "Model returned incomplete criterion scores (This attempt used 1 analysis.)"
            : "Model returned incomplete criterion scores";
        await ctx.db.patch(resume._id, {
          status: nextStatus,
          errorMessage,
          contentHash: args.contentHash ?? resume.contentHash,
        });
        await releaseHashClaimForResume(ctx, {
          ...resume,
          contentHash: args.contentHash ?? resume.contentHash,
          status: nextStatus,
        });
        await applyQuota(action);
        const b = await ctx.db.get(batch._id);
        if (b && nextStatus === "failed") {
          await ctx.db.patch(batch._id, {
            failedFiles: b.failedFiles + 1,
            completedFiles: b.completedFiles + 1,
          });
        } else if (b) {
          await ctx.db.patch(batch._id, {
            completedFiles: b.completedFiles + 1,
          });
        }
      } else {
        await ctx.db.patch(resume._id, {
          status: "scored",
          contentHash: args.contentHash ?? resume.contentHash,
          pageCount: args.pageCount,
          extractedTextStorageId: args.extractedTextStorageId,
          errorMessage: undefined,
          quotaConsumed: true,
        });
        await ctx.db.insert("analysisResults", {
          accountId: resume.accountId,
          jobPostingId: resume.jobPostingId,
          resumeFileId: resume._id,
          scoringRubricVersionId: batch.scoringRubricVersionId,
          ...args.result,
          criteria,
          createdAt: Date.now(),
        });
        await applyQuota(action);
        const b = await ctx.db.get(batch._id);
        if (b) {
          await ctx.db.patch(batch._id, {
            completedFiles: b.completedFiles + 1,
          });
        }
      }
    }

    const fresh = await ctx.db.get(batch._id);
    if (
      fresh &&
      fresh.completedFiles >= fresh.totalFiles &&
      (fresh.status === "running" || fresh.status === "queued")
    ) {
      await ctx.db.patch(batch._id, {
        status: "completed",
        completedAt: Date.now(),
      });
      await ctx.db.insert("notifications", {
        accountId: batch.accountId,
        title: "Batch completed",
        body: `${fresh.completedFiles} files processed (${fresh.failedFiles} failed, ${fresh.skippedDuplicates} duplicates).`,
        read: false,
        createdAt: Date.now(),
        expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
      });
    } else if (fresh && fresh.status === "running") {
      const pending = await ctx.db
        .query("resumeFiles")
        .withIndex("by_batch_and_status", (q) =>
          q.eq("batchId", batch._id).eq("status", "uploaded"),
        )
        .take(1);
      const running = await ctx.db
        .query("resumeFiles")
        .withIndex("by_batch", (q) => q.eq("batchId", batch._id))
        .collect();
      const activeCount = running.filter((r) =>
        ["parsing", "parsed", "scoring"].includes(r.status),
      ).length;
      if (pending[0] && activeCount < MAX_CONCURRENT) {
        await ctx.scheduler.runAfter(
          0,
          internal.screeningActions.processResume,
          { resumeFileId: pending[0]._id },
        );
      }
    }
  },
});

export const markStatus = internalMutation({
  args: {
    resumeFileId: v.id("resumeFiles"),
    status: v.union(
      v.literal("parsing"),
      v.literal("parsed"),
      v.literal("scoring"),
    ),
  },
  handler: async (ctx, args) => {
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || resume.status === "canceled") return;
    await ctx.db.patch(args.resumeFileId, { status: args.status });
  },
});

/** Re-queue a failed resume (consumes 1 analysis). */
export const retryFailedResume = mutation({
  args: { resumeFileId: v.id("resumeFiles") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);
    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }

    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || resume.accountId !== account._id) {
      throw new Error("Resume not found");
    }
    if (resume.status !== "failed") {
      throw new Error("Only failed resumes can be retried");
    }
    if (!resume.storageId) {
      throw new Error("Resume file missing storage");
    }

    const job = await assertAccountOwnsJob(
      ctx,
      account._id,
      resume.jobPostingId,
    );
    if (job.status !== "active") {
      throw new Error("Archived jobs cannot accept retries");
    }

    const rubric = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "confirmed"),
      )
      .order("desc")
      .first();
    if (!rubric) {
      throw new Error("Confirm a scoring rubric before retrying");
    }

    const inFlight = await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "running"),
      )
      .first();
    const queued = await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "queued"),
      )
      .first();
    if (inFlight || queued) {
      throw new Error("Another batch is already in progress");
    }

    if (remainingAnalyses(account) < 1) {
      throw new Error("No analyses remaining");
    }

    // Drop prior hash claim so retry can re-claim (or detect a newer duplicate)
    const priorClaims = await ctx.db
      .query("contentHashClaims")
      .withIndex("by_job_and_hash", (q) =>
        q
          .eq("jobPostingId", resume.jobPostingId)
          .eq("contentHash", resume.contentHash),
      )
      .collect();
    for (const c of priorClaims) {
      if (c.resumeFileId === resume._id) await ctx.db.delete(c._id);
    }

    const clientRequestId = `retry_${resume._id}_${now}`;
    const batchId = await ctx.db.insert("batches", {
      accountId: account._id,
      jobPostingId: job._id,
      scoringRubricVersionId: rubric._id,
      status: "queued",
      totalFiles: 1,
      completedFiles: 0,
      failedFiles: 0,
      skippedDuplicates: 0,
      reservedAnalyses: 1,
      settledAnalyses: 0,
      clientRequestId,
      createdAt: now,
    });

    const { sources } = await reserveAnalyses(ctx, account, 1, batchId);
    await ctx.db.patch(resume._id, {
      batchId,
      status: "uploaded",
      errorMessage: undefined,
      contentHash: "pending",
      hashClaimedAt: undefined,
      quotaSource: sources[0] as QuotaSource,
      humanReview: "unreviewed",
    });
    await ctx.db.patch(batchId, { status: "running" });
    await ctx.scheduler.runAfter(0, internal.screeningActions.processResume, {
      resumeFileId: resume._id,
    });
    return { batchId };
  },
});

/** Immediately delete one resume + analysis + storage. */
export const deleteResume = mutation({
  args: { resumeFileId: v.id("resumeFiles") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || resume.accountId !== account._id) {
      throw new Error("Resume not found");
    }
    if (
      resume.status === "uploaded" ||
      resume.status === "parsing" ||
      resume.status === "parsed" ||
      resume.status === "scoring"
    ) {
      throw new Error("Cancel the batch before deleting an in-progress resume");
    }

    const results = await ctx.db
      .query("analysisResults")
      .withIndex("by_resume", (q) => q.eq("resumeFileId", resume._id))
      .collect();
    for (const r of results) await ctx.db.delete(r._id);

    if (resume.contentHash && resume.contentHash !== "pending") {
      const claims = await ctx.db
        .query("contentHashClaims")
        .withIndex("by_job_and_hash", (q) =>
          q
            .eq("jobPostingId", resume.jobPostingId)
            .eq("contentHash", resume.contentHash),
        )
        .collect();
      for (const c of claims) {
        if (c.resumeFileId === resume._id) await ctx.db.delete(c._id);
      }
    }

    if (resume.storageId) {
      const claim = await ctx.db
        .query("uploadClaims")
        .withIndex("by_storage", (q) => q.eq("storageId", resume.storageId!))
        .unique();
      if (claim) await ctx.db.delete(claim._id);
      try {
        await ctx.storage.delete(resume.storageId);
      } catch {
        /* ignore */
      }
    }
    if (resume.extractedTextStorageId) {
      try {
        await ctx.storage.delete(resume.extractedTextStorageId);
      } catch {
        /* ignore */
      }
    }
    await ctx.db.delete(resume._id);
    return { deleted: true as const };
  },
});

/** Fail stuck batches so Account can upload again. */
export const sweepStaleBatches = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - BATCH_STALE_MS;
    const candidates = await ctx.db.query("batches").order("desc").take(300);
    for (const batch of candidates) {
      if (batch.status !== "running" && batch.status !== "queued") continue;
      if (batch.createdAt > cutoff) continue;

      const resumes = await ctx.db
        .query("resumeFiles")
        .withIndex("by_batch", (q) => q.eq("batchId", batch._id))
        .collect();
      let failedExtra = 0;
      for (const r of resumes) {
        if (
          r.status === "uploaded" ||
          r.status === "parsing" ||
          r.status === "parsed" ||
          r.status === "scoring"
        ) {
          const source: QuotaSource = r.quotaSource ?? "monthly";
          await ctx.db.patch(r._id, {
            status: "failed",
            errorMessage: "Batch timed out",
          });
          await releaseOneAnalysis(
            ctx,
            batch.accountId,
            batch._id,
            r._id,
            source,
          );
          failedExtra += 1;
        }
      }
      await ctx.db.patch(batch._id, {
        status: "completed",
        completedAt: Date.now(),
        completedFiles: batch.totalFiles,
        failedFiles: batch.failedFiles + failedExtra,
      });
    }
  },
});
