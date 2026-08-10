/**
 * Quota lifecycle rules for screening.
 *
 * Model: reserve at batch start (balance already decremented).
 * Terminal must settle (keep charge) or release (refund) exactly once.
 *
 * Policy (ADR 0004): settle when Analysis Result is complete OR a billable
 * provider call succeeded (paid OCR / scoring completion). Otherwise release.
 */

export type TerminalOutcome = "scored" | "failed" | "duplicate";

/** Only not-yet-started work may refund quota immediately on cancel. */
export function cancelShouldReleaseQuota(status: string): boolean {
  return status === "uploaded";
}

/**
 * Decide settle vs release for a resume terminal event.
 */
export function quotaActionForResumeTerminal(args: {
  outcome: TerminalOutcome;
  scoredComplete: boolean;
  resumeAlreadyFinalized: boolean;
  /** Paid OCR and/or scoring model returned successfully in this run. */
  billableProviderSucceeded: boolean;
}): "settle" | "release" | "noop" {
  if (args.resumeAlreadyFinalized) return "noop";
  if (args.outcome === "scored" && args.scoredComplete) return "settle";
  if (args.billableProviderSucceeded) return "settle";
  return "release";
}

export function isResumeQuotaFinalized(status: string): boolean {
  return (
    status === "scored" || status === "failed" || status === "duplicate"
  );
}
