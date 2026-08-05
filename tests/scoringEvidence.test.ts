import { describe, expect, it } from "vitest";
import {
  filterEvidenceQuotes,
  scoredCriteriaComplete,
} from "../convex/lib/scoring";

describe("filterEvidenceQuotes", () => {
  it("keeps a quote present only in redacted text", () => {
    const raw = "Email me at a@b.com for Zendesk tickets";
    const redacted = "Email me at [EMAIL] for Zendesk tickets";
    expect(
      filterEvidenceQuotes(["Email me at [EMAIL] for Zendesk"], raw, redacted),
    ).toEqual(["Email me at [EMAIL] for Zendesk"]);
  });

  it("keeps a quote present in raw source text", () => {
    const raw = "Four years with Zendesk and Intercom";
    expect(
      filterEvidenceQuotes(["Four years with Zendesk"], raw, raw),
    ).toEqual(["Four years with Zendesk"]);
  });

  it("drops invented quotes", () => {
    expect(
      filterEvidenceQuotes(["totally made up"], "real resume text", "real resume text"),
    ).toEqual([]);
  });
});

describe("scoredCriteriaComplete", () => {
  it("requires every rubric criterion id", () => {
    expect(scoredCriteriaComplete(["a", "b", "c"], ["a", "b"])).toBe(false);
    expect(scoredCriteriaComplete(["a", "b", "c"], ["a", "b", "c"])).toBe(
      true,
    );
  });

  it("rejects empty rubric", () => {
    expect(scoredCriteriaComplete([], [])).toBe(false);
  });
});
