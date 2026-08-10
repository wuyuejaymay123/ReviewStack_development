import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { modules } from "../convex/test.setup";

/**
 * ADR 0004: reserved Quota settles when a Billable Provider Call succeeded,
 * even if the Analysis Run ends failed. Pure failures release.
 */
async function seedReservedRun(t: ReturnType<typeof convexTest>) {
  return t.run(async (ctx) => {
    const now = Date.now();
    const accountId = await ctx.db.insert("accounts", {
      name: "Test Co",
      timezone: "UTC",
      trialAnalysesRemaining: 0,
      // Post-reserve: was 10, reserved 1
      monthlyAnalysesRemaining: 9,
      topupAnalysesRemaining: 0,
      subscriptionStatus: "active",
      createdAt: now,
    });
    const jobPostingId = await ctx.db.insert("jobPostings", {
      accountId,
      title: "Engineer",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    const jdId = await ctx.db.insert("jobDescriptionVersions", {
      jobPostingId,
      accountId,
      rawText: "Need TypeScript.",
      createdAt: now,
    });
    const rubricId = await ctx.db.insert("scoringRubricVersions", {
      jobPostingId,
      accountId,
      jobDescriptionVersionId: jdId,
      status: "confirmed",
      criteria: [
        {
          id: "c1",
          name: "TS",
          description: "TypeScript experience",
          weight: 100,
          mustHave: false,
          anchors: ["0", "1", "2", "3", "4"],
        },
      ],
      createdAt: now,
      confirmedAt: now,
    });
    const batchId = await ctx.db.insert("batches", {
      accountId,
      jobPostingId,
      scoringRubricVersionId: rubricId,
      status: "running",
      totalFiles: 1,
      completedFiles: 0,
      failedFiles: 0,
      skippedDuplicates: 0,
      reservedAnalyses: 1,
      settledAnalyses: 0,
      clientRequestId: "req-1",
      createdAt: now,
    });
    const resumeFileId = await ctx.db.insert("resumeFiles", {
      accountId,
      jobPostingId,
      batchId,
      fileName: "a.pdf",
      contentHash: "pending",
      quotaSource: "monthly",
      status: "scoring",
      humanReview: "unreviewed",
      uploadedAt: now,
      expiresAt: now + 90 * 24 * 60 * 60 * 1000,
    });
    return { accountId, batchId, resumeFileId };
  });
}

describe("onResumeTerminal Quota settlement (ADR 0004)", () => {
  it("keeps reserved Quota when a failed run had a Billable Provider Call", async () => {
    const t = convexTest(schema, modules);
    const { accountId, batchId, resumeFileId } = await seedReservedRun(t);

    await t.mutation(internal.screening.onResumeTerminal, {
      resumeFileId,
      outcome: "failed",
      errorMessage: "Model timeout",
      billableProviderSucceeded: true,
    });

    const snapshot = await t.run(async (ctx) => {
      const account = await ctx.db.get(accountId);
      const batch = await ctx.db.get(batchId);
      const resume = await ctx.db.get(resumeFileId);
      const ledger = await ctx.db
        .query("quotaLedger")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resumeFileId))
        .collect();
      return {
        monthly: account!.monthlyAnalysesRemaining,
        settledAnalyses: batch!.settledAnalyses,
        status: resume!.status,
        errorMessage: resume!.errorMessage,
        quotaConsumed: resume!.quotaConsumed,
        kinds: ledger.map((r) => r.kind).sort(),
      };
    });

    expect(snapshot).toEqual({
      monthly: 9,
      settledAnalyses: 1,
      status: "failed",
      errorMessage: "Model timeout (This attempt used 1 analysis.)",
      quotaConsumed: true,
      kinds: ["settle"],
    });
  });

  it("releases reserved Quota when a failed run had no Billable Provider Call", async () => {
    const t = convexTest(schema, modules);
    const { accountId, batchId, resumeFileId } = await seedReservedRun(t);

    await t.mutation(internal.screening.onResumeTerminal, {
      resumeFileId,
      outcome: "failed",
      errorMessage: "DOCX has no extractable text",
      billableProviderSucceeded: false,
    });

    const snapshot = await t.run(async (ctx) => {
      const account = await ctx.db.get(accountId);
      const batch = await ctx.db.get(batchId);
      const resume = await ctx.db.get(resumeFileId);
      const ledger = await ctx.db
        .query("quotaLedger")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resumeFileId))
        .collect();
      return {
        monthly: account!.monthlyAnalysesRemaining,
        settledAnalyses: batch!.settledAnalyses,
        status: resume!.status,
        errorMessage: resume!.errorMessage,
        quotaConsumed: resume!.quotaConsumed,
        kinds: ledger.map((r) => r.kind).sort(),
      };
    });

    expect(snapshot).toEqual({
      monthly: 10,
      settledAnalyses: 0,
      status: "failed",
      errorMessage: "DOCX has no extractable text",
      quotaConsumed: undefined,
      kinds: ["release"],
    });
  });

  it("settles when scoring returns incomplete criteria (model already responded)", async () => {
    const t = convexTest(schema, modules);
    const { accountId, batchId, resumeFileId } = await seedReservedRun(t);

    await t.mutation(internal.screening.onResumeTerminal, {
      resumeFileId,
      outcome: "scored",
      billableProviderSucceeded: true,
      result: {
        modelPolicyVersion: "test",
        totalScore: 50,
        criteria: [],
        strengths: [],
        concerns: [],
        evidenceCoverage: "limited",
        missingItems: [],
      },
    });

    const snapshot = await t.run(async (ctx) => {
      const account = await ctx.db.get(accountId);
      const batch = await ctx.db.get(batchId);
      const resume = await ctx.db.get(resumeFileId);
      const ledger = await ctx.db
        .query("quotaLedger")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resumeFileId))
        .collect();
      return {
        monthly: account!.monthlyAnalysesRemaining,
        settledAnalyses: batch!.settledAnalyses,
        status: resume!.status,
        quotaConsumed: resume!.quotaConsumed,
        kinds: ledger.map((r) => r.kind),
      };
    });

    expect(snapshot).toEqual({
      monthly: 9,
      settledAnalyses: 1,
      status: "failed",
      quotaConsumed: true,
      kinds: ["settle"],
    });
  });

  it("settles a complete Analysis Result and keeps reserved Quota", async () => {
    const t = convexTest(schema, modules);
    const { accountId, batchId, resumeFileId } = await seedReservedRun(t);

    await t.mutation(internal.screening.onResumeTerminal, {
      resumeFileId,
      outcome: "scored",
      billableProviderSucceeded: true,
      result: {
        modelPolicyVersion: "test",
        totalScore: 80,
        criteria: [
          {
            criterionId: "c1",
            rating: 3,
            mustHaveStatus: "clear_evidence",
            quotes: ["TypeScript"],
            rationale: "Listed",
          },
        ],
        strengths: ["TS"],
        concerns: [],
        evidenceCoverage: "complete",
        missingItems: [],
      },
    });

    const snapshot = await t.run(async (ctx) => {
      const account = await ctx.db.get(accountId);
      const batch = await ctx.db.get(batchId);
      const resume = await ctx.db.get(resumeFileId);
      const results = await ctx.db
        .query("analysisResults")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resumeFileId))
        .collect();
      const ledger = await ctx.db
        .query("quotaLedger")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resumeFileId))
        .collect();
      return {
        monthly: account!.monthlyAnalysesRemaining,
        settledAnalyses: batch!.settledAnalyses,
        status: resume!.status,
        quotaConsumed: resume!.quotaConsumed,
        resultCount: results.length,
        kinds: ledger.map((r) => r.kind),
      };
    });

    expect(snapshot).toEqual({
      monthly: 9,
      settledAnalyses: 1,
      status: "scored",
      quotaConsumed: true,
      resultCount: 1,
      kinds: ["settle"],
    });
  });
});
