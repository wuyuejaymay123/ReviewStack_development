import type { GenericMutationCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";
import {
  allocateQuotaSources,
  applyAllocation,
  type QuotaSource,
} from "./quotaAllocate";

type MutationCtx = GenericMutationCtx<DataModel>;

export type { QuotaSource };

export function remainingAnalyses(account: Doc<"accounts">): number {
  if (account.subscriptionStatus === "trial") {
    return account.trialAnalysesRemaining;
  }
  return account.monthlyAnalysesRemaining + account.topupAnalysesRemaining;
}

/**
 * Reserve analyses; returns one source per unit (monthly preferred, then topup).
 */
export async function reserveAnalyses(
  ctx: MutationCtx,
  account: Doc<"accounts">,
  amount: number,
  batchId: Id<"batches">,
): Promise<{ sources: QuotaSource[] }> {
  const sources = allocateQuotaSources(account, amount);
  if (sources.length === 0) return { sources };

  const next = applyAllocation(account, sources);
  await ctx.db.patch(account._id, next);

  // Ledger: one row per source group for readability
  const counts: Record<QuotaSource, number> = {
    trial: 0,
    monthly: 0,
    topup: 0,
  };
  for (const s of sources) counts[s] += 1;
  for (const source of ["trial", "monthly", "topup"] as QuotaSource[]) {
    if (counts[source] <= 0) continue;
    await ctx.db.insert("quotaLedger", {
      accountId: account._id,
      kind: "reserve",
      amount: counts[source],
      source,
      batchId,
      createdAt: Date.now(),
    });
  }

  return { sources };
}

/** True if this resume already settled or released (idempotency guard). */
export async function resumeQuotaAlreadyClosed(
  ctx: MutationCtx,
  resumeFileId: Id<"resumeFiles">,
): Promise<boolean> {
  const rows = await ctx.db
    .query("quotaLedger")
    .withIndex("by_resume", (q) => q.eq("resumeFileId", resumeFileId))
    .collect();
  return rows.some((r) => r.kind === "settle" || r.kind === "release");
}

export async function settleOneAnalysis(
  ctx: MutationCtx,
  accountId: Id<"accounts">,
  batchId: Id<"batches">,
  resumeFileId: Id<"resumeFiles">,
  source: QuotaSource,
): Promise<boolean> {
  if (await resumeQuotaAlreadyClosed(ctx, resumeFileId)) {
    return false;
  }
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
  return true;
}

export async function releaseOneAnalysis(
  ctx: MutationCtx,
  accountId: Id<"accounts">,
  batchId: Id<"batches">,
  resumeFileId: Id<"resumeFiles">,
  source: QuotaSource,
): Promise<boolean> {
  if (await resumeQuotaAlreadyClosed(ctx, resumeFileId)) {
    return false;
  }
  const account = await ctx.db.get(accountId);
  if (!account) return false;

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
  return true;
}
