import { describe, expect, it } from "vitest";
import {
  bucketMustHaveStatus,
  summarizeMustHaveSignal,
} from "../convex/lib/mustHaveSignal";

describe("bucketMustHaveStatus", () => {
  it("maps clear evidence and N/A to ok", () => {
    expect(bucketMustHaveStatus("clear_evidence")).toBe("ok");
    expect(bucketMustHaveStatus("not_applicable")).toBe("ok");
  });

  it("maps not found and ambiguous to needs_look, not fail", () => {
    expect(bucketMustHaveStatus("not_found")).toBe("needs_look");
    expect(bucketMustHaveStatus("ambiguous")).toBe("needs_look");
  });

  it("maps clear mismatch to high_risk", () => {
    expect(bucketMustHaveStatus("clear_mismatch")).toBe("high_risk");
  });
});

describe("summarizeMustHaveSignal", () => {
  const rubric = [
    { id: "a", mustHave: true },
    { id: "b", mustHave: true },
    { id: "c", mustHave: false },
  ];

  it("counts only must-have criteria", () => {
    const signal = summarizeMustHaveSignal(rubric, [
      { criterionId: "a", mustHaveStatus: "clear_evidence" },
      { criterionId: "b", mustHaveStatus: "not_found" },
      { criterionId: "c", mustHaveStatus: "clear_mismatch" },
    ]);
    expect(signal).toEqual({
      ok: 1,
      needsLook: 1,
      highRisk: 0,
      totalMustHave: 2,
    });
  });

  it("treats missing must-have scores as needs_look", () => {
    const signal = summarizeMustHaveSignal(rubric, [
      { criterionId: "a", mustHaveStatus: "clear_evidence" },
    ]);
    expect(signal).toEqual({
      ok: 1,
      needsLook: 1,
      highRisk: 0,
      totalMustHave: 2,
    });
  });

  it("returns zero totals when the rubric has no must-haves", () => {
    expect(
      summarizeMustHaveSignal([{ id: "x", mustHave: false }], [
        { criterionId: "x", mustHaveStatus: "clear_mismatch" },
      ]),
    ).toEqual({
      ok: 0,
      needsLook: 0,
      highRisk: 0,
      totalMustHave: 0,
    });
  });
});
