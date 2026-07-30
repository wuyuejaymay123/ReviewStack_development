import type { GenericMutationCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";

type MutationCtx = GenericMutationCtx<DataModel>;

export function remainingAnalyses(account: Doc<"accounts">): number {
  if (account.subscriptionStatus === "trial") {
    return account.trialAnalysesRemaining;
  }
  return account.monthlyAnalysesRemaining + account.topupAnalysesRemaining;
}

/** Reserve analyses; prefers monthly then topup, or trial. */
export async function reserveAnalyses(
  ctx: MutationCtx,
  account: Doc<"accounts">,
  amount: number,
  batchId: Id<"batches">,
): Promise<{ source: "trial" | "monthly" | "topup" }> {
  if (amount <= 0) return { source: "monthly" };

  if (account.subscriptionStatus === "trial") {
    if (account.trialAnalysesRemaining < amount) {
      throw new Error("Insufficient trial analyses");
    }
    await ctx.db.patch(account._id, {
      trialAnalysesRemaining: account.trialAnalysesRemaining - amount,
    });
    await ctx.db.insert("quotaLedger", {
      accountId: account._id,
      kind: "reserve",
      amount,
      source: "trial",
      batchId,
      createdAt: Date.now(),
    });
    return { source: "trial" };
  }

  const available =
    account.monthlyAnalysesRemaining + account.topupAnalysesRemaining;
  if (available < amount) {
    throw new Error("Insufficient analyses remaining");
  }

  let left = amount;
  let monthly = account.monthlyAnalysesRemaining;
  let topup = account.topupAnalysesRemaining;
  const fromMonthly = Math.min(monthly, left);
  monthly -= fromMonthly;
  left -= fromMonthly;
  const fromTopup = left;
  topup -= fromTopup;

  await ctx.db.patch(account._id, {
    monthlyAnalysesRemaining: monthly,
    topupAnalysesRemaining: topup,
  });
  await ctx.db.insert("quotaLedger", {
    accountId: account._id,
    kind: "reserve",
    amount,
    source: fromTopup > 0 && fromMonthly === 0 ? "topup" : "monthly",
    batchId,
    createdAt: Date.now(),
  });
  return { source: fromMonthly > 0 ? "monthly" : "topup" };
}

export async function settleOneAnalysis(
  ctx: MutationCtx,
  accountId: Id<"accounts">,
  batchId: Id<"batches">,
  resumeFileId: Id<"resumeFiles">,
  source: "trial" | "monthly" | "topup",
) {
  await ctx.db.insert("quotaLedger", {
    accountId,
    kind: "settle",
    amount: 1,
    source,
    batchId,
    resumeFileId,
    createdAt: Date.now(),
  });
  const batch = await ctx.db.get(batchId);
  if (batch) {
    await ctx.db.patch(batchId, {
      settledAnalyses: batch.settledAnalyses + 1,
    });
  }
}

export async function releaseOneAnalysis(
  ctx: MutationCtx,
  account: Doc<"accounts">,
  batchId: Id<"batches">,
  resumeFileId: Id<"resumeFiles">,
  source: "trial" | "monthly" | "topup",
) {
  if (source === "trial") {
    await ctx.db.patch(account._id, {
      trialAnalysesRemaining: account.trialAnalysesRemaining + 1,
    });
  } else if (source === "monthly") {
    await ctx.db.patch(account._id, {
      monthlyAnalysesRemaining: account.monthlyAnalysesRemaining + 1,
    });
  } else {
    await ctx.db.patch(account._id, {
      topupAnalysesRemaining: account.topupAnalysesRemaining + 1,
    });
  }
  await ctx.db.insert("quotaLedger", {
    accountId: account._id,
    kind: "release",
    amount: 1,
    source,
    batchId,
    resumeFileId,
    createdAt: Date.now(),
  });
}
