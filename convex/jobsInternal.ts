import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { Criterion } from "./lib/rubric";
import {
  RUBRIC_GEN_PER_JOB_PER_UTC_DAY,
  canGenerateRubric,
  rubricGenUsedOnDay,
  utcDayKey,
} from "./lib/rubricGenLimit";

export const getForRubricGen = internalQuery({
  args: {
    jobPostingId: v.id("jobPostings"),
    clerkUserId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", args.clerkUserId))
      .unique();
    if (!user) throw new Error("Unauthorized");

    const job = await ctx.db.get(args.jobPostingId);
    if (!job || job.accountId !== user.accountId) {
      throw new Error("Job not found");
    }

    const account = await ctx.db.get(user.accountId);
    if (!account) throw new Error("Account not found");
    const now = Date.now();
    if (account.subscriptionStatus === "trial") {
      if (account.trialAnalysesRemaining <= 0) {
        throw new Error("Account is read-only");
      }
    } else if (account.subscriptionStatus === "active") {
      // ok
    } else if (account.subscriptionStatus === "past_due") {
      if (
        account.gracePeriodEndsAt === undefined ||
        account.gracePeriodEndsAt <= now
      ) {
        throw new Error("Account is read-only");
      }
    } else {
      throw new Error("Account is read-only");
    }

    const jd = await ctx.db
      .query("jobDescriptionVersions")
      .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
      .order("desc")
      .first();
    if (!jd) throw new Error("Job description missing");

    const draft = await ctx.db
      .query("scoringRubricVersions")
      .withIndex("by_job_and_status", (q) =>
        q.eq("jobPostingId", job._id).eq("status", "draft"),
      )
      .order("desc")
      .first();
    if (!draft) throw new Error("Draft rubric missing");

    return {
      rubricId: draft._id,
      title: job.title,
      jdText: jd.rawText,
    };
  },
});

export const markRubricGenerating = internalMutation({
  args: { rubricId: v.id("scoringRubricVersions") },
  handler: async (ctx, args) => {
    const rubric = await ctx.db.get(args.rubricId);
    if (!rubric) throw new Error("Draft rubric not found");
    const job = await ctx.db.get(rubric.jobPostingId);
    if (!job) throw new Error("Job not found");

    const day = utcDayKey();
    const used = rubricGenUsedOnDay(
      job.rubricGenDayKey,
      job.rubricGenCount,
      day,
    );
    if (!canGenerateRubric(used)) {
      throw new Error(
        `Daily rubric generation limit reached (${RUBRIC_GEN_PER_JOB_PER_UTC_DAY} per job per UTC day)`,
      );
    }

    await ctx.db.patch(args.rubricId, {
      generationStatus: "pending",
      generationError: undefined,
    });
  },
});

export const markRubricFailed = internalMutation({
  args: {
    rubricId: v.id("scoringRubricVersions"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.rubricId, {
      generationStatus: "failed",
      generationError: args.error,
    });
  },
});

export const saveGeneratedRubric = internalMutation({
  args: {
    rubricId: v.id("scoringRubricVersions"),
    criteria: v.array(
      v.object({
        id: v.string(),
        name: v.string(),
        description: v.string(),
        weight: v.number(),
        mustHave: v.boolean(),
        anchors: v.array(v.string()),
        rationale: v.optional(v.string()),
      }),
    ),
    warnings: v.array(v.string()),
    modelPolicyVersion: v.string(),
  },
  handler: async (ctx, args) => {
    const rubric = await ctx.db.get(args.rubricId);
    if (!rubric || rubric.status !== "draft") {
      throw new Error("Draft rubric not found");
    }
    const job = await ctx.db.get(rubric.jobPostingId);
    if (!job) throw new Error("Job not found");
    const day = utcDayKey();
    const prev = rubricGenUsedOnDay(
      job.rubricGenDayKey,
      job.rubricGenCount,
      day,
    );
    if (!canGenerateRubric(prev)) {
      throw new Error(
        `Daily rubric generation limit reached (${RUBRIC_GEN_PER_JOB_PER_UTC_DAY} per job per UTC day)`,
      );
    }
    await ctx.db.patch(args.rubricId, {
      criteria: args.criteria as Criterion[],
      warnings: args.warnings,
      modelPolicyVersion: args.modelPolicyVersion,
      generationStatus: "ready",
      generationError: undefined,
    });
    await ctx.db.patch(rubric.jobPostingId, {
      updatedAt: Date.now(),
      rubricGenDayKey: day,
      rubricGenCount: prev + 1,
    });
  },
});
