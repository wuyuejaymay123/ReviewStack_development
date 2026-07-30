import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { Criterion } from "./lib/rubric";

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
    await ctx.db.patch(args.rubricId, {
      criteria: args.criteria as Criterion[],
      warnings: args.warnings,
      modelPolicyVersion: args.modelPolicyVersion,
      generationStatus: "ready",
      generationError: undefined,
    });
    await ctx.db.patch(rubric.jobPostingId, { updatedAt: Date.now() });
  },
});
