/**
 * Resolve whether an existing content-hash claim blocks a new resume.
 * Terminal owners (failed / canceled / duplicate) do not block reclaim.
 */
export function claimOutcomeForExistingOwner(args: {
  existingResumeId: string;
  claimantResumeId: string;
  ownerStatus: string | null;
}): "idempotent" | "duplicate" | "reclaimable" {
  if (args.existingResumeId === args.claimantResumeId) {
    return "idempotent";
  }
  if (
    args.ownerStatus === null ||
    args.ownerStatus === "failed" ||
    args.ownerStatus === "canceled" ||
    args.ownerStatus === "duplicate"
  ) {
    return "reclaimable";
  }
  return "duplicate";
}
