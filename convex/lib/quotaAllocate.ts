/** Pure quota allocation helpers — unit-tested without Convex. */

export type QuotaSource = "trial" | "monthly" | "topup";

export type QuotaBalances = {
  subscriptionStatus: string;
  trialAnalysesRemaining: number;
  monthlyAnalysesRemaining: number;
  topupAnalysesRemaining: number;
};

/**
 * Allocate one source per reserved analysis unit.
 * Prefer monthly, then top-up; trial uses trial only.
 * Throws if insufficient — expected values are independent of callers.
 */
export function allocateQuotaSources(
  account: QuotaBalances,
  amount: number,
): QuotaSource[] {
  if (amount <= 0) return [];

  if (account.subscriptionStatus === "trial") {
    if (account.trialAnalysesRemaining < amount) {
      throw new Error("Insufficient trial analyses");
    }
    return Array.from({ length: amount }, () => "trial" as const);
  }

  const available =
    account.monthlyAnalysesRemaining + account.topupAnalysesRemaining;
  if (available < amount) {
    throw new Error("Insufficient analyses remaining");
  }

  const sources: QuotaSource[] = [];
  let monthly = account.monthlyAnalysesRemaining;
  let topup = account.topupAnalysesRemaining;
  for (let i = 0; i < amount; i++) {
    if (monthly > 0) {
      sources.push("monthly");
      monthly -= 1;
    } else {
      sources.push("topup");
      topup -= 1;
    }
  }
  return sources;
}

export function applyAllocation(
  account: QuotaBalances,
  sources: QuotaSource[],
): Pick<
  QuotaBalances,
  "trialAnalysesRemaining" | "monthlyAnalysesRemaining" | "topupAnalysesRemaining"
> {
  let trial = account.trialAnalysesRemaining;
  let monthly = account.monthlyAnalysesRemaining;
  let topup = account.topupAnalysesRemaining;
  for (const s of sources) {
    if (s === "trial") trial -= 1;
    else if (s === "monthly") monthly -= 1;
    else topup -= 1;
  }
  return {
    trialAnalysesRemaining: trial,
    monthlyAnalysesRemaining: monthly,
    topupAnalysesRemaining: topup,
  };
}
