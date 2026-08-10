import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const humanReviewStatus = v.union(
  v.literal("unreviewed"),
  v.literal("needs_further_review"),
  v.literal("advance"),
  v.literal("do_not_proceed"),
);

const jobStatus = v.union(v.literal("active"), v.literal("archived"));

const rubricStatus = v.union(v.literal("draft"), v.literal("confirmed"));

const criterionValidator = v.object({
  id: v.string(),
  name: v.string(),
  description: v.string(),
  weight: v.number(),
  mustHave: v.boolean(),
  anchors: v.array(v.string()),
  rationale: v.optional(v.string()),
});

export default defineSchema({
  users: defineTable({
    clerkUserId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    accountId: v.id("accounts"),
    createdAt: v.number(),
  })
    .index("by_clerk_user", ["clerkUserId"])
    .index("by_account", ["accountId"]),

  accounts: defineTable({
    name: v.string(),
    timezone: v.string(),
    trialAnalysesRemaining: v.number(),
    monthlyAnalysesRemaining: v.number(),
    topupAnalysesRemaining: v.number(),
    subscriptionStatus: v.union(
      v.literal("trial"),
      v.literal("active"),
      v.literal("past_due"),
      v.literal("canceled"),
      v.literal("expired"),
    ),
    paddleCustomerId: v.optional(v.string()),
    paddleSubscriptionId: v.optional(v.string()),
    currentPeriodEnd: v.optional(v.number()),
    gracePeriodEndsAt: v.optional(v.number()),
    createdAt: v.number(),
  }),

  platformSettings: defineTable({
    key: v.string(),
    writesEnabled: v.boolean(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  jobPostings: defineTable({
    accountId: v.id("accounts"),
    title: v.string(),
    status: jobStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
    /** UTC date key YYYY-MM-DD for rubric generation rate limit. */
    rubricGenDayKey: v.optional(v.string()),
    /** Successful rubric generations on rubricGenDayKey. */
    rubricGenCount: v.optional(v.number()),
  })
    .index("by_account", ["accountId"])
    .index("by_account_and_status", ["accountId", "status"]),

  jobDescriptionVersions: defineTable({
    jobPostingId: v.id("jobPostings"),
    accountId: v.id("accounts"),
    rawText: v.string(),
    createdAt: v.number(),
  }).index("by_job", ["jobPostingId"]),

  scoringRubricVersions: defineTable({
    jobPostingId: v.id("jobPostings"),
    accountId: v.id("accounts"),
    jobDescriptionVersionId: v.id("jobDescriptionVersions"),
    status: rubricStatus,
    criteria: v.array(criterionValidator),
    modelPolicyVersion: v.optional(v.string()),
    generationStatus: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("ready"),
        v.literal("failed"),
      ),
    ),
    generationError: v.optional(v.string()),
    warnings: v.optional(v.array(v.string())),
    createdAt: v.number(),
    confirmedAt: v.optional(v.number()),
  })
    .index("by_job", ["jobPostingId"])
    .index("by_job_and_status", ["jobPostingId", "status"]),

  batches: defineTable({
    accountId: v.id("accounts"),
    jobPostingId: v.id("jobPostings"),
    scoringRubricVersionId: v.id("scoringRubricVersions"),
    status: v.union(
      v.literal("queued"),
      v.literal("running"),
      v.literal("completed"),
      v.literal("canceled"),
    ),
    totalFiles: v.number(),
    completedFiles: v.number(),
    failedFiles: v.number(),
    skippedDuplicates: v.number(),
    reservedAnalyses: v.number(),
    settledAnalyses: v.number(),
    clientRequestId: v.string(),
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
  })
    .index("by_account", ["accountId"])
    .index("by_account_and_status", ["accountId", "status"])
    .index("by_job", ["jobPostingId"])
    .index("by_client_request", ["accountId", "clientRequestId"]),

  resumeFiles: defineTable({
    accountId: v.id("accounts"),
    jobPostingId: v.id("jobPostings"),
    batchId: v.optional(v.id("batches")),
    fileName: v.string(),
    contentHash: v.string(),
    storageId: v.optional(v.id("_storage")),
    extractedTextStorageId: v.optional(v.id("_storage")),
    pageCount: v.optional(v.number()),
    /** Which Quota bucket was reserved for this Resume File. */
    quotaSource: v.optional(
      v.union(v.literal("trial"), v.literal("monthly"), v.literal("topup")),
    ),
    /** True when reserved Quota was settled (kept) for this Analysis Run. */
    quotaConsumed: v.optional(v.boolean()),
    /** Set once contentHash is claimed; prevents same-batch double score. */
    hashClaimedAt: v.optional(v.number()),
    status: v.union(
      v.literal("uploaded"),
      v.literal("parsing"),
      v.literal("parsed"),
      v.literal("scoring"),
      v.literal("scored"),
      v.literal("failed"),
      v.literal("duplicate"),
      v.literal("canceled"),
    ),
    errorMessage: v.optional(v.string()),
    humanReview: humanReviewStatus,
    uploadedAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_job", ["jobPostingId"])
    .index("by_batch", ["batchId"])
    .index("by_job_and_hash", ["jobPostingId", "contentHash"])
    .index("by_expires", ["expiresAt"])
    .index("by_batch_and_status", ["batchId", "status"])
    .index("by_storage", ["storageId"]),

  /** Tracks which Account uploaded a Convex storage blob (anti cross-tenant attach). */
  uploadClaims: defineTable({
    accountId: v.id("accounts"),
    storageId: v.id("_storage"),
    createdAt: v.number(),
  }).index("by_storage", ["storageId"]),

  /** Paddle webhook idempotency (inserted only after successful handling). */
  paddleEvents: defineTable({
    eventId: v.string(),
    eventType: v.string(),
    processedAt: v.number(),
  }).index("by_event_id", ["eventId"]),

  /**
   * Per-job content-hash lock so parallel processResume cannot both score
   * the same file bytes. Claim mutation also patches the job for OCC.
   */
  contentHashClaims: defineTable({
    jobPostingId: v.id("jobPostings"),
    contentHash: v.string(),
    resumeFileId: v.id("resumeFiles"),
    createdAt: v.number(),
  }).index("by_job_and_hash", ["jobPostingId", "contentHash"]),

  analysisResults: defineTable({
    accountId: v.id("accounts"),
    jobPostingId: v.id("jobPostings"),
    resumeFileId: v.id("resumeFiles"),
    scoringRubricVersionId: v.id("scoringRubricVersions"),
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
    createdAt: v.number(),
  })
    .index("by_resume", ["resumeFileId"])
    .index("by_job", ["jobPostingId"])
    .index("by_job_and_created", ["jobPostingId", "createdAt"]),

  quotaLedger: defineTable({
    accountId: v.id("accounts"),
    kind: v.union(
      v.literal("reserve"),
      v.literal("settle"),
      v.literal("release"),
      v.literal("grant_trial"),
      v.literal("grant_monthly"),
      v.literal("grant_topup"),
    ),
    amount: v.number(),
    source: v.union(
      v.literal("trial"),
      v.literal("monthly"),
      v.literal("topup"),
    ),
    batchId: v.optional(v.id("batches")),
    resumeFileId: v.optional(v.id("resumeFiles")),
    note: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_account", ["accountId"])
    .index("by_resume", ["resumeFileId"]),

  notifications: defineTable({
    accountId: v.id("accounts"),
    title: v.string(),
    body: v.string(),
    read: v.boolean(),
    createdAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_account", ["accountId"])
    .index("by_account_and_created", ["accountId", "createdAt"]),
});
