import { v } from "convex/values";
import { internalQuery } from "./_generated/server";

export const getProcessPayload = internalQuery({
  args: { resumeFileId: v.id("resumeFiles") },
  handler: async (ctx, args) => {
    const resume = await ctx.db.get(args.resumeFileId);
    if (!resume || !resume.batchId) return null;
    const batch = await ctx.db.get(resume.batchId);
    if (!batch) return null;
    const rubric = await ctx.db.get(batch.scoringRubricVersionId);
    if (!rubric) return null;
    return { resume, batch, rubric, duplicateOf: null as null };
  },
});

export const findDuplicate = internalQuery({
  args: {
    jobPostingId: v.id("jobPostings"),
    contentHash: v.string(),
    excludeResumeId: v.id("resumeFiles"),
  },
  handler: async (ctx, args) => {
    const matches = await ctx.db
      .query("resumeFiles")
      .withIndex("by_job_and_hash", (q) =>
        q
          .eq("jobPostingId", args.jobPostingId)
          .eq("contentHash", args.contentHash),
      )
      .collect();
    return (
      matches.find(
        (m) =>
          m._id !== args.excludeResumeId &&
          m.status !== "failed" &&
          m.status !== "canceled" &&
          m.status !== "duplicate",
      ) ?? null
    );
  },
});
