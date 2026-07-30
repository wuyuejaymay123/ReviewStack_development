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
} from "./lib/quota";
import { assertWritesEnabled } from "./lib/platform";

const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_FILES = 100;
const MAX_CONCURRENT = 5;

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    await assertWritesEnabled(ctx);
    return await ctx.storage.generateUploadUrl();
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

    const rows = await Promise.all(
      resumes.map(async (r) => {
        const result = await ctx.db
          .query("analysisResults")
          .withIndex("by_resume", (q) => q.eq("resumeFileId", r._id))
          .order("desc")
          .first();
        return {
          ...r,
          totalScore: result?.totalScore,
          strengthsCount: result?.strengths.length ?? 0,
          concernsCount: result?.concerns.length ?? 0,
          evidenceCoverage: result?.evidenceCoverage,
          analysisResultId: result?._id,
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
    let extractedText: string | null = null;
    if (resume.extractedTextStorageId) {
      extractedText = await ctx.storage.getUrl(resume.extractedTextStorageId).then(
        async (url) => {
          if (!url) return null;
          // URL only — client can fetch; keep null server-side for size
          return null;
        },
      );
    }
    const textUrl = resume.extractedTextStorageId
      ? await ctx.storage.getUrl(resume.extractedTextStorageId)
      : null;
    const fileUrl = resume.storageId
      ? await ctx.storage.getUrl(resume.storageId)
      : null;

    return { resume, result, rubric, textUrl, fileUrl, extractedText };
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
      return { batchId: existing._id };
    }

    // Reserve for all files; duplicates/failures release later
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

    await reserveAnalyses(ctx, account, need, batchId);

    const resumeIds = [];
    for (const file of args.files) {
      const resumeId = await ctx.db.insert("resumeFiles", {
        accountId: account._id,
        jobPostingId: job._id,
        batchId,
        fileName: file.fileName,
        contentHash: "pending",
        storageId: file.storageId,
        status: "uploaded",
        humanReview: "unreviewed",
        uploadedAt: now,
        expiresAt: now + RETENTION_MS,
      });
      resumeIds.push(resumeId);
    }

    await ctx.db.patch(batchId, { status: "running" });
    await ctx.db.patch(job._id, { updatedAt: now });

    // Kick off up to MAX_CONCURRENT workers
    for (const id of resumeIds.slice(0, MAX_CONCURRENT)) {
      await ctx.scheduler.runAfter(0, internal.screeningActions.processResume, {
        resumeFileId: id,
      });
    }

    return { batchId };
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
        // Only cancel not-yet-finished; in-flight may still complete
        if (r.status === "uploaded") {
          await ctx.db.patch(r._id, { status: "canceled" });
          const freshAccount = await ctx.db.get(account._id);
          if (freshAccount) {
            const source =
              freshAccount.subscriptionStatus === "trial"
                ? "trial"
                : "monthly";
            await releaseOneAnalysis(
              ctx,
              freshAccount,
              batch._id,
              r._id,
              source,
            );
            released += 1;
          }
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
    const batch = await ctx.db.get(resume.batchId);
    if (!batch) return;
    const account = await ctx.db.get(resume.accountId);
    if (!account) return;

    const source =
      account.subscriptionStatus === "trial" ? "trial" : "monthly";

    if (args.outcome === "duplicate") {
      await ctx.db.patch(resume._id, {
        status: "duplicate",
        contentHash: args.contentHash ?? resume.contentHash,
        errorMessage: "Duplicate of an existing resume in this job",
      });
      await releaseOneAnalysis(
        ctx,
        account,
        batch._id,
        resume._id,
        source,
      );
      await ctx.db.patch(batch._id, {
        skippedDuplicates: batch.skippedDuplicates + 1,
        completedFiles: batch.completedFiles + 1,
      });
    } else if (args.outcome === "failed") {
      await ctx.db.patch(resume._id, {
        status: "failed",
        errorMessage: args.errorMessage ?? "Processing failed",
        contentHash: args.contentHash ?? resume.contentHash,
        pageCount: args.pageCount,
      });
      await releaseOneAnalysis(
        ctx,
        account,
        batch._id,
        resume._id,
        source,
      );
      await ctx.db.patch(batch._id, {
        failedFiles: batch.failedFiles + 1,
        completedFiles: batch.completedFiles + 1,
      });
    } else if (args.outcome === "scored" && args.result) {
      await ctx.db.patch(resume._id, {
        status: "scored",
        contentHash: args.contentHash ?? resume.contentHash,
        pageCount: args.pageCount,
        extractedTextStorageId: args.extractedTextStorageId,
        errorMessage: undefined,
      });
      await ctx.db.insert("analysisResults", {
        accountId: resume.accountId,
        jobPostingId: resume.jobPostingId,
        resumeFileId: resume._id,
        scoringRubricVersionId: batch.scoringRubricVersionId,
        ...args.result,
        createdAt: Date.now(),
      });
      await settleOneAnalysis(
        ctx,
        account._id,
        batch._id,
        resume._id,
        source,
      );
      await ctx.db.patch(batch._id, {
        completedFiles: batch.completedFiles + 1,
      });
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
      // Schedule next pending uploaded file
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
    await ctx.db.patch(args.resumeFileId, { status: args.status });
  },
});
