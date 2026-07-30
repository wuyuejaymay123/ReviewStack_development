import { v } from "convex/values";
import { query } from "./_generated/server";
import {
  assertAccountOwnsJob,
  requireIdentity,
} from "./lib/auth";

/** Build CSV rows for a job's latest analysis results. */
export const exportJobCsv = query({
  args: { jobPostingId: v.id("jobPostings") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    await assertAccountOwnsJob(ctx, account._id, args.jobPostingId);

    const resumes = await ctx.db
      .query("resumeFiles")
      .withIndex("by_job", (q) => q.eq("jobPostingId", args.jobPostingId))
      .collect();

    const header = [
      "file_name",
      "status",
      "human_review",
      "total_score",
      "evidence_coverage",
      "strengths",
      "concerns",
      "must_have_summary",
      "uploaded_at_iso",
    ];

    const lines = [header.join(",")];
    for (const resume of resumes.sort((a, b) => a.uploadedAt - b.uploadedAt)) {
      const result = await ctx.db
        .query("analysisResults")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resume._id))
        .order("desc")
        .first();

      const mustHave = (result?.criteria ?? [])
        .map((c) => `${c.criterionId}:${c.mustHaveStatus}`)
        .join("; ");

      const row = [
        csvEscape(resume.fileName),
        resume.status,
        resume.humanReview,
        result ? String(result.totalScore) : "",
        result?.evidenceCoverage ?? "",
        csvEscape((result?.strengths ?? []).join(" | ")),
        csvEscape((result?.concerns ?? []).join(" | ")),
        csvEscape(mustHave),
        new Date(resume.uploadedAt).toISOString(),
      ];
      lines.push(row.join(","));
    }

    return {
      fileName: `reviewstack-export-${args.jobPostingId}.csv`,
      csv: lines.join("\n"),
    };
  },
});

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
