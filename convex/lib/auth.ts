import type {
  GenericMutationCtx,
  GenericQueryCtx,
} from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";

type QueryCtx = GenericQueryCtx<DataModel>;
type MutationCtx = GenericMutationCtx<DataModel>;

export type AuthIdentity = {
  user: Doc<"users">;
  account: Doc<"accounts">;
};

export async function getIdentity(
  ctx: QueryCtx | MutationCtx,
): Promise<AuthIdentity | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  const users = await ctx.db
    .query("users")
    .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", identity.subject))
    .collect();
  if (users.length === 0) return null;
  const user = users.sort((a, b) => a.createdAt - b.createdAt)[0];

  const account = await ctx.db.get(user.accountId);
  if (!account) return null;

  return { user, account };
}

export async function requireIdentity(
  ctx: QueryCtx | MutationCtx,
): Promise<AuthIdentity> {
  const identity = await getIdentity(ctx);
  if (!identity) {
    throw new Error("Unauthorized");
  }
  return identity;
}

export async function assertAccountOwnsJob(
  ctx: QueryCtx | MutationCtx,
  accountId: Id<"accounts">,
  jobPostingId: Id<"jobPostings">,
) {
  const job = await ctx.db.get(jobPostingId);
  if (!job || job.accountId !== accountId) {
    throw new Error("Job not found");
  }
  return job;
}

/** Account may write (upload/analyze) when trial/active or within past_due grace. */
export function accountCanWrite(account: Doc<"accounts">, now: number): boolean {
  if (account.subscriptionStatus === "trial") {
    return account.trialAnalysesRemaining > 0;
  }
  if (account.subscriptionStatus === "active") {
    return true;
  }
  if (account.subscriptionStatus === "past_due") {
    return (
      account.gracePeriodEndsAt !== undefined &&
      account.gracePeriodEndsAt > now
    );
  }
  return false;
}

export function remainingAnalyses(account: Doc<"accounts">): number {
  if (account.subscriptionStatus === "trial") {
    return account.trialAnalysesRemaining;
  }
  return (
    account.monthlyAnalysesRemaining + account.topupAnalysesRemaining
  );
}
