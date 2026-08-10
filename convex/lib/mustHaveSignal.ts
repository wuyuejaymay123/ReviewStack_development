/**
 * Must-have Signal — UI summary of must-have Criterion evidence statuses.
 * Never treats “not found” as an automatic fail/reject (product-spec).
 */

export type MustHaveEvidenceStatus =
  | "clear_evidence"
  | "not_found"
  | "ambiguous"
  | "clear_mismatch"
  | "not_applicable";

export type MustHaveBucket = "ok" | "needs_look" | "high_risk";

export type MustHaveSignal = {
  ok: number;
  needsLook: number;
  highRisk: number;
  totalMustHave: number;
};

export function bucketMustHaveStatus(
  status: MustHaveEvidenceStatus | string,
): MustHaveBucket {
  switch (status) {
    case "clear_evidence":
    case "not_applicable":
      return "ok";
    case "clear_mismatch":
      return "high_risk";
    case "not_found":
    case "ambiguous":
    default:
      return "needs_look";
  }
}

export function summarizeMustHaveSignal(
  rubricCriteria: Array<{ id: string; mustHave: boolean }>,
  resultCriteria: Array<{
    criterionId: string;
    mustHaveStatus: MustHaveEvidenceStatus | string;
  }>,
): MustHaveSignal {
  const mustHaveIds = rubricCriteria
    .filter((c) => c.mustHave)
    .map((c) => c.id);
  const byId = new Map(
    resultCriteria.map((c) => [c.criterionId, c.mustHaveStatus]),
  );

  let ok = 0;
  let needsLook = 0;
  let highRisk = 0;

  for (const id of mustHaveIds) {
    const status = byId.get(id);
    if (!status) {
      needsLook += 1;
      continue;
    }
    const bucket = bucketMustHaveStatus(status);
    if (bucket === "ok") ok += 1;
    else if (bucket === "high_risk") highRisk += 1;
    else needsLook += 1;
  }

  return {
    ok,
    needsLook,
    highRisk,
    totalMustHave: mustHaveIds.length,
  };
}
