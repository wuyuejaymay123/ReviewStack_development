import { describe, expect, it } from "vitest";
import { claimOutcomeForExistingOwner } from "../convex/lib/contentHashClaim";

/**
 * Parallel claimContentHash must not let two active resumes both win the same hash.
 * Failed / canceled / duplicate owners release the hash for reclaim.
 */
type ClaimMap = Map<string, { resumeId: string; status: string }>;

function claimHash(
  claims: ClaimMap,
  jobId: string,
  hash: string,
  resumeId: string,
  ownerLookup: (id: string) => string | null = (id) =>
    claims.get(`${jobId}:${hash}`)?.resumeId === id
      ? (claims.get(`${jobId}:${hash}`)?.status ?? null)
      : null,
): "claimed" | "duplicate" {
  const key = `${jobId}:${hash}`;
  const existing = claims.get(key);
  if (existing) {
    const outcome = claimOutcomeForExistingOwner({
      existingResumeId: existing.resumeId,
      claimantResumeId: resumeId,
      ownerStatus: ownerLookup(existing.resumeId) ?? existing.status,
    });
    if (outcome === "idempotent") return "claimed";
    if (outcome === "duplicate") return "duplicate";
    // reclaimable
  }
  claims.set(key, { resumeId, status: "uploaded" });
  return "claimed";
}

describe("contentHash claim contract", () => {
  it("second resume with same hash is duplicate while owner is active", () => {
    const claims: ClaimMap = new Map();
    expect(claimHash(claims, "job1", "abc", "r1")).toBe("claimed");
    expect(claimHash(claims, "job1", "abc", "r2")).toBe("duplicate");
    expect(claims.get("job1:abc")?.resumeId).toBe("r1");
  });

  it("same resume can re-claim idempotently", () => {
    const claims: ClaimMap = new Map();
    expect(claimHash(claims, "job1", "abc", "r1")).toBe("claimed");
    expect(claimHash(claims, "job1", "abc", "r1")).toBe("claimed");
  });

  it("different jobs do not collide", () => {
    const claims: ClaimMap = new Map();
    expect(claimHash(claims, "job1", "abc", "r1")).toBe("claimed");
    expect(claimHash(claims, "job2", "abc", "r2")).toBe("claimed");
  });

  it("failed owner does not block a new resume with the same hash", () => {
    const claims: ClaimMap = new Map([
      ["job1:abc", { resumeId: "r1", status: "failed" }],
    ]);
    expect(claimHash(claims, "job1", "abc", "r2")).toBe("claimed");
    expect(claims.get("job1:abc")?.resumeId).toBe("r2");
  });

  it("canceled owner does not block a new resume with the same hash", () => {
    const claims: ClaimMap = new Map([
      ["job1:abc", { resumeId: "r1", status: "canceled" }],
    ]);
    expect(claimHash(claims, "job1", "abc", "r2")).toBe("claimed");
    expect(claims.get("job1:abc")?.resumeId).toBe("r2");
  });
});

describe("claimOutcomeForExistingOwner", () => {
  it("marks scored owner as duplicate for another resume", () => {
    expect(
      claimOutcomeForExistingOwner({
        existingResumeId: "r1",
        claimantResumeId: "r2",
        ownerStatus: "scored",
      }),
    ).toBe("duplicate");
  });
});
