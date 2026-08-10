import { describe, expect, it } from "vitest";
import {
  cancelShouldReleaseQuota,
  isResumeQuotaFinalized,
  quotaActionForResumeTerminal,
} from "../convex/lib/quotaLifecycle";

describe("cancelShouldReleaseQuota", () => {
  it("releases only when work has not started (uploaded)", () => {
    expect(cancelShouldReleaseQuota("uploaded")).toBe(true);
    expect(cancelShouldReleaseQuota("parsing")).toBe(false);
    expect(cancelShouldReleaseQuota("scoring")).toBe(false);
  });
});

describe("quotaActionForResumeTerminal", () => {
  it("settles a complete scored result", () => {
    expect(
      quotaActionForResumeTerminal({
        outcome: "scored",
        scoredComplete: true,
        resumeAlreadyFinalized: false,
        billableProviderSucceeded: false,
      }),
    ).toBe("settle");
  });

  it("settles failed runs after a billable provider success", () => {
    expect(
      quotaActionForResumeTerminal({
        outcome: "failed",
        scoredComplete: false,
        resumeAlreadyFinalized: false,
        billableProviderSucceeded: true,
      }),
    ).toBe("settle");
  });

  it("settles incomplete scored runs after model response", () => {
    expect(
      quotaActionForResumeTerminal({
        outcome: "scored",
        scoredComplete: false,
        resumeAlreadyFinalized: false,
        billableProviderSucceeded: true,
      }),
    ).toBe("settle");
  });

  it("releases when no billable provider work succeeded", () => {
    expect(
      quotaActionForResumeTerminal({
        outcome: "failed",
        scoredComplete: false,
        resumeAlreadyFinalized: false,
        billableProviderSucceeded: false,
      }),
    ).toBe("release");
    expect(
      quotaActionForResumeTerminal({
        outcome: "duplicate",
        scoredComplete: false,
        resumeAlreadyFinalized: false,
        billableProviderSucceeded: false,
      }),
    ).toBe("release");
  });

  it("noops when resume already finalized", () => {
    expect(
      quotaActionForResumeTerminal({
        outcome: "scored",
        scoredComplete: true,
        resumeAlreadyFinalized: true,
        billableProviderSucceeded: true,
      }),
    ).toBe("noop");
  });
});

describe("isResumeQuotaFinalized", () => {
  it("treats scored/failed/duplicate as finalized, not canceled", () => {
    expect(isResumeQuotaFinalized("scored")).toBe(true);
    expect(isResumeQuotaFinalized("canceled")).toBe(false);
    expect(isResumeQuotaFinalized("scoring")).toBe(false);
  });
});
