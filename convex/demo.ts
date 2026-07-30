import { query } from "./_generated/server";
import { getIdentity } from "./lib/auth";

/**
 * Read-only synthetic Demo workspace. Not stored on the Account;
 * never consumes quota; not exportable as real candidates.
 */
export const workspace = query({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentity(ctx);
    const hasJobs = identity
      ? (
          await ctx.db
            .query("jobPostings")
            .withIndex("by_account", (q) =>
              q.eq("accountId", identity.account._id),
            )
            .take(1)
        ).length > 0
      : false;

    return {
      showEmptyCta: !hasJobs,
      demo: {
        jobTitle: "Product Designer (Demo)",
        note: "Synthetic demo — not real candidates. Does not use trial analyses.",
        candidates: [
          {
            id: "demo-1",
            label: "Candidate 001",
            score: 86,
            humanReview: "unreviewed",
            strength: "Strong portfolio narrative with measurable launch impact",
            concern: "Limited B2B SaaS examples",
            quote:
              "Led redesign of onboarding that lifted activation 18% in two quarters",
          },
          {
            id: "demo-2",
            label: "Candidate 002",
            score: 71,
            humanReview: "needs_further_review",
            strength: "Solid Figma systems experience",
            concern: "Sparse evidence of stakeholder facilitation",
            quote: "Maintained a 120-component design system used by 8 squads",
          },
          {
            id: "demo-3",
            label: "Candidate 003",
            score: 54,
            humanReview: "unreviewed",
            strength: "Relevant consumer app background",
            concern: "Must-have enterprise experience not evidenced",
            quote: "Shipped mobile checkout flows for a marketplace app",
          },
        ],
      },
    };
  },
});
