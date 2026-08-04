import { describe, expect, it } from "vitest";

/**
 * Parallel claimContentHash must not let two resumes both win the same hash.
 * Production uses OCC via patching the job + contentHashClaims table.
 */
type ClaimMap = Map<string, string>;

function claimHash(
  claims: ClaimMap,
  jobId: string,
  hash: string,
  resumeId: string,
): "claimed" | "duplicate" {
  const key = `${jobId}:${hash}`;
  const existing = claims.get(key);
  if (existing && existing !== resumeId) return "duplicate";
  claims.set(key, resumeId);
  return "claimed";
}

describe("contentHash claim contract", () => {
  it("second resume with same hash is duplicate", () => {
    const claims: ClaimMap = new Map();
    expect(claimHash(claims, "job1", "abc", "r1")).toBe("claimed");
    expect(claimHash(claims, "job1", "abc", "r2")).toBe("duplicate");
    expect(claims.get("job1:abc")).toBe("r1");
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
});
