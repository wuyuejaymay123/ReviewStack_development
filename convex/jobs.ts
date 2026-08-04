import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  accountCanWrite,
  assertAccountOwnsJob,
  requireIdentity,
} from "./lib/auth";
import { fallbackCriteria } from "./lib/rubric";
import { assertWritesEnabled } from "./lib/platform";

export const list = query({
  args: {
    status: v.optional(v.union(v.literal("active"), v.literal("archived"))),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const jobs = args.status
      ? await ctx.db
          .query("jobPostings")
          .withIndex("by_account_and_status", (q) =>
            q.eq("accountId", account._id).eq("status", args.status!),
          )
          .collect()
      : await ctx.db
          .query("jobPostings")
          .withIndex("by_account", (q) => q.eq("accountId", account._id))
          .collect();

    const enriched = await Promise.all(
      jobs.map(async (job) => {
        const confirmed = await ctx.db
          .query("scoringRubricVersions")
          .withIndex("by_job_and_status", (q) =>
            q.eq("jobPostingId", job._id).eq("status", "confirmed"),
          )
          .order("desc")
          .first();
        const unreviewed = await ctx.db
          .query("resumeFiles")
          .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
          .collect();
        const unreviewedCount = unreviewed.filter(
          (r) => r.humanReview === "unreviewed",
        ).length;
        return {
          ...job,
          hasConfirmedRubric: confirmed !== null,
          resumeCount: unreviewed.length,
          unreviewedCount,
        };
      }),
    );

    return enriched.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const get = query({
  args: { jobPostingId: v.id("jobPostings") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const job = await ctx.db.get(args.jobPostingId);
    if (!job || job.accountId !== account._id) {
      return null;
    }
    const jd = await ctx.db
      .query("jobDescriptionVersions")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .order("desc")
      .first();
    const draftRubric = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "draft"),
      )
      .order("desc")
      .first();
    const confirmedRubric = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "confirmed"),
      )
      .order("desc")
      .first();
    return { job, jd, draftRubric, confirmedRubric };
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    jdText: v.string(),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);

    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }

    const title = args.title.trim();
    const jdText = args.jdText.trim();
    if (!title || !jdText) {
      throw new Error("Title and job description are required");
    }

    if (account.subscriptionStatus === "trial") {
      const activeJobs = await ctx.db
        .query("jobPostings")
        .withIndex("by_account_and_status", (q) =>
          q.eq("accountId", account._id).eq("status", "active"),
        )
        .collect();
      if (activeJobs.length >= 1) {
        throw new Error("Trial accounts are limited to 1 active job");
      }
    }

    const jobPostingId = await ctx.db.insert("jobPostings", {
      accountId: account._id,
      title,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    const jobDescriptionVersionId = await ctx.db.insert(
      "jobDescriptionVersions",
      {
        jobPostingId,
        accountId: account._id,
        rawText: jdText,
        createdAt: now,
      },
    );

    const rubricId = await ctx.db.insert("scoringRubricVersions", {
      jobPostingId,
      accountId: account._id,
      jobDescriptionVersionId,
      status: "draft",
      criteria: fallbackCriteria(),
      modelPolicyVersion: "provisional-v0",
      generationStatus: "pending",
      createdAt: now,
    });

    return { jobPostingId, rubricId };
  },
});

export const setStatus = mutation({
  args: {
    jobPostingId: v.id("jobPostings"),
    status: v.union(v.literal("active"), v.literal("archived")),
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

    if (args.status === "active" && job.status === "archived") {
      if (account.subscriptionStatus === "trial") {
        const activeJobs = await ctx.db
          .query("jobPostings")
          .withIndex("by_account_and_status", (q) =>
            q.eq("accountId", account._id).eq("status", "active"),
          )
          .collect();
        if (activeJobs.length >= 1) {
          throw new Error("Trial accounts are limited to 1 active job");
        }
      }
    }

    await ctx.db.patch(job._id, {
      status: args.status,
      updatedAt: Date.now(),
    });
  },
});

/** Open a new draft rubric version after a confirmed one (re-run generation). */
export const startNewRubricVersion = mutation({
  args: { jobPostingId: v.id("jobPostings") },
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

    const confirmed = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "confirmed"),
      )
      .order("desc")
      .first();
    if (!confirmed) {
      throw new Error("Confirm an initial rubric before starting a new version");
    }

    const existingDraft = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "draft"),
      )
      .order("desc")
      .first();
    if (existingDraft) {
      return { rubricId: existingDraft._id };
    }

    const jd = await ctx.db
      .query("jobDescriptionVersions")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .order("desc")
      .first();
    if (!jd) throw new Error("Job description missing");

    const rubricId = await ctx.db.insert("scoringRubricVersions", {
      jobPostingId: job._id,
      accountId: account._id,
      jobDescriptionVersionId: jd._id,
      status: "draft",
      criteria: fallbackCriteria(),
      modelPolicyVersion: "provisional-v0",
      generationStatus: "pending",
      createdAt: now,
    });
    await ctx.db.patch(job._id, { updatedAt: now });
    return { rubricId };
  },
});

/** Permanently delete a job and all related resumes / analyses / rubrics. */
export const deleteJob = mutation({
  args: {
    jobPostingId: v.id("jobPostings"),
    confirmTitle: v.string(),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const job = await assertAccountOwnsJob(
      ctx,
      account._id,
      args.jobPostingId,
    );
    if (args.confirmTitle.trim() !== job.title) {
      throw new Error("Title confirmation does not match");
    }

    const running = await ctx.db
      .query("batches")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .collect();
    if (
      running.some((b) => b.status === "running" || b.status === "queued")
    ) {
      throw new Error("Cancel the running batch before deleting this job");
    }

    const jds = await ctx.db
      .query("jobDescriptionVersions")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .collect();
    for (const jd of jds) await ctx.db.delete(jd._id);

    const rubrics = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .collect();
    for (const r of rubrics) await ctx.db.delete(r._id);

    const resumes = await ctx.db
      .query("resumeFiles")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .collect();
    for (const resume of resumes) {
      const results = await ctx.db
        .query("analysisResults")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resume._id))
        .collect();
      for (const res of results) await ctx.db.delete(res._id);
      if (resume.contentHash && resume.contentHash !== "pending") {
        const claims = await ctx.db
          .query("contentHashClaims")
          .withIndex("by_job_and_hash", (q) =>
            q
              .eq("jobPostingId", job._id)
              .eq("contentHash", resume.contentHash),
          )
          .collect();
        for (const c of claims) await ctx.db.delete(c._id);
      }
      if (resume.storageId) {
        const claim = await ctx.db
          .query("uploadClaims")
          .withIndex("by_storage", (q) =>
            q.eq("storageId", resume.storageId!),
          )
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
    }

    for (const b of running) await ctx.db.delete(b._id);
    await ctx.db.delete(job._id);
    return { deleted: true as const };
  },
});

export const updateDraftCriterion = mutation({
  args: {
    rubricId: v.id("scoringRubricVersions"),
    criterionId: v.string(),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    weight: v.optional(v.number()),
    mustHave: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);
    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }
    const rubric = await ctx.db.get(args.rubricId);
    if (!rubric || rubric.accountId !== account._id) {
      throw new Error("Rubric not found");
    }
    if (rubric.status !== "draft") {
      throw new Error("Only draft rubrics can be edited");
    }

    const criteria = rubric.criteria.map((c) => {
      if (c.id !== args.criterionId) return c;
      return {
        ...c,
        name: args.name ?? c.name,
        description: args.description ?? c.description,
        weight: args.weight ?? c.weight,
        mustHave: args.mustHave ?? c.mustHave,
      };
    });

    await ctx.db.patch(rubric._id, { criteria });
  },
});

export const confirmRubric = mutation({
  args: {
    rubricId: v.id("scoringRubricVersions"),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const now = Date.now();
    await assertWritesEnabled(ctx);
    if (!accountCanWrite(account, now)) {
      throw new Error("Account is read-only");
    }

    const rubric = await ctx.db.get(args.rubricId);
    if (!rubric || rubric.accountId !== account._id) {
      throw new Error("Rubric not found");
    }
    if (rubric.status !== "draft") {
      throw new Error("Rubric already confirmed");
    }
    if (rubric.generationStatus === "pending") {
      throw new Error("Wait for rubric generation to finish before confirming");
    }
    // Allow confirm after failed generation (fallback criteria) or ready

    const weightSum = rubric.criteria.reduce((s, c) => s + c.weight, 0);
    if (Math.round(weightSum) !== 100) {
      throw new Error("Criterion weights must sum to 100");
    }
    if (rubric.criteria.length < 3 || rubric.criteria.length > 6) {
      throw new Error("Rubric must have 3–6 criteria");
    }

    await ctx.db.patch(rubric._id, {
      status: "confirmed",
      confirmedAt: now,
    });
    await ctx.db.patch(rubric.jobPostingId, { updatedAt: now });

    return { rubricId: rubric._id };
  },
});
