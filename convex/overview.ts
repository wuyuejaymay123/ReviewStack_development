import { query } from "./_generated/server";
import { getIdentity, remainingAnalyses } from "./lib/auth";

export const summary = query({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentity(ctx);
    if (!identity) return null;
    const { account } = identity;

    const jobs = await ctx.db
      .query("jobPostings")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "active"),
      )
      .collect();

    const runningBatch = await ctx.db
      .query("batches")
      .withIndex("by_account_and_status", (q) =>
        q.eq("accountId", account._id).eq("status", "running"),
      )
      .first();

    let unreviewed = 0;
    let failedFiles = 0;
    const attention: Array<{
      jobId: string;
      title: string;
      kind: "unreviewed" | "failed" | "rubric";
      detail: string;
    }> = [];

    for (const job of jobs) {
      const resumes = await ctx.db
        .query("resumeFiles")
        .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
        .collect();
      const jobUnreviewed = resumes.filter(
        (r) => r.humanReview === "unreviewed" && r.status !== "failed",
      ).length;
      const jobFailed = resumes.filter((r) => r.status === "failed").length;
      unreviewed += jobUnreviewed;
      failedFiles += jobFailed;

      if (jobUnreviewed > 0) {
        attention.push({
          jobId: job._id,
          title: `${job.title} — ${jobUnreviewed} unreviewed`,
          kind: "unreviewed",
          detail: "Confirm review before shortlisting",
        });
      }
      if (jobFailed > 0) {
        attention.push({
          jobId: job._id,
          title: `${job.title} — ${jobFailed} failed files`,
          kind: "failed",
          detail: "Replace files and retry",
        });
      }

      const confirmed = await ctx.db
        .query("scoringRubricVersions")
        .withIndex("by_job_and_status", (q) =>
          q.eq("jobPostingId", job._id).eq("status", "confirmed"),
        )
        .first();
      if (!confirmed) {
        attention.push({
          jobId: job._id,
          title: `Rubric draft ready — ${job.title}`,
          kind: "rubric",
          detail: "Confirm rubric to unlock upload",
        });
      }
    }

    const recentJobs = await Promise.all(
      jobs
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 8)
        .map(async (job) => {
          const resumes = await ctx.db
            .query("resumeFiles")
            .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
            .collect();
          return {
            id: job._id,
            title: job.title,
            status: job.status,
            unreviewed: resumes.filter((r) => r.humanReview === "unreviewed")
              .length,
            resumeCount: resumes.length,
            updatedAt: job.updatedAt,
          };
        }),
    );

    return {
      analysesRemaining: remainingAnalyses(account),
      subscriptionStatus: account.subscriptionStatus,
      activeJobCount: jobs.length,
      unreviewed,
      failedFiles,
      runningBatch: runningBatch
        ? {
            id: runningBatch._id,
            completed: runningBatch.completedFiles,
            total: runningBatch.totalFiles,
          }
        : null,
      attention: attention.slice(0, 8),
      recentJobs,
    };
  },
});
