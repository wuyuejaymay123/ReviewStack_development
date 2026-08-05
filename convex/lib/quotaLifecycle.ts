/**
 * Quota lifecycle rules for screening.
 *
 * Model: reserve at batch start (balance already decremented).
 * Terminal must settle (keep charge) or release (refund) exactly once.
 *
 * Invariant: a complete successful Analysis Result always settles —
 * even if the batch was canceled while AI/OCR was in flight.
 */

export type ResumeProcessStatus =
  | "uploaded"
  | "parsing"
  | "parsed"
  | "scoring"
  | "scored"
  | "failed"
  | "duplicate"
  | "canceled";

export type TerminalOutcome = "scored" | "failed" | "duplicate";

/** Only not-yet-started work may refund quota immediately on cancel. */
export function cancelShouldReleaseQuota(status: string): boolean {
  return status === "uploaded";
}

/**
 * Decide settle vs release for a resume terminal event.
 * Complete scored results always settle (user pays when analysis succeeds).
 */
export function quotaActionForResumeTerminal(args: {
  outcome: TerminalOutcome;
  scoredComplete: boolean;
  resumeAlreadyFinalized: boolean;
}): "settle" | "release" | "noop" {
  if (args.resumeAlreadyFinalized) return "noop";
  if (args.outcome === "scored" && args.scoredComplete) return "settle";
  return "release";
}

export function isResumeQuotaFinalized(status: string): boolean {
  return (
    status === "scored" || status === "failed" || status === "duplicate"
  );
}
