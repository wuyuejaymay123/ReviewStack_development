import { describe, expect, it } from "vitest";
import {
  allocateQuotaSources,
  applyAllocation,
} from "../convex/lib/quotaAllocate";

describe("allocateQuotaSources", () => {
  it("reserves each trial unit from trial when Account is on trial", () => {
    const sources = allocateQuotaSources(
      {
        subscriptionStatus: "trial",
        trialAnalysesRemaining: 10,
        monthlyAnalysesRemaining: 0,
        topupAnalysesRemaining: 0,
      },
      3,
    );
    expect(sources).toEqual(["trial", "trial", "trial"]);
  });

  it("prefers monthly then topup for paid Account", () => {
    const sources = allocateQuotaSources(
      {
        subscriptionStatus: "active",
        trialAnalysesRemaining: 0,
        monthlyAnalysesRemaining: 2,
        topupAnalysesRemaining: 5,
      },
      4,
    );
    expect(sources).toEqual(["monthly", "monthly", "topup", "topup"]);
  });

  it("uses only topup when monthly is empty", () => {
    const sources = allocateQuotaSources(
      {
        subscriptionStatus: "active",
        trialAnalysesRemaining: 0,
        monthlyAnalysesRemaining: 0,
        topupAnalysesRemaining: 3,
      },
      2,
    );
    expect(sources).toEqual(["topup", "topup"]);
  });

  it("throws when paid Account lacks enough analyses", () => {
    expect(() =>
      allocateQuotaSources(
        {
          subscriptionStatus: "active",
          trialAnalysesRemaining: 0,
          monthlyAnalysesRemaining: 1,
          topupAnalysesRemaining: 1,
        },
        3,
      ),
    ).toThrow("Insufficient analyses remaining");
  });
});

describe("applyAllocation", () => {
  it("decrements the buckets matching allocated sources", () => {
    const next = applyAllocation(
      {
        subscriptionStatus: "active",
        trialAnalysesRemaining: 0,
        monthlyAnalysesRemaining: 2,
        topupAnalysesRemaining: 5,
      },
      ["monthly", "monthly", "topup"],
    );
    expect(next).toEqual({
      trialAnalysesRemaining: 0,
      monthlyAnalysesRemaining: 0,
      topupAnalysesRemaining: 4,
    });
  });
});
