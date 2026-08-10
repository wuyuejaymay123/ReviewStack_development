import { describe, expect, it } from "vitest";
import {
  RUBRIC_GEN_PER_JOB_PER_UTC_DAY,
  canGenerateRubric,
  rubricGenUsedOnDay,
  utcDayKey,
} from "../convex/lib/rubricGenLimit";

describe("rubricGenUsedOnDay", () => {
  it("returns today's count when day keys match", () => {
    expect(rubricGenUsedOnDay("2026-08-05", 3, "2026-08-05")).toBe(3);
  });

  it("resets to zero when the UTC day changes", () => {
    expect(rubricGenUsedOnDay("2026-08-04", 5, "2026-08-05")).toBe(0);
  });

  it("treats missing count as zero on the same day", () => {
    expect(rubricGenUsedOnDay("2026-08-05", undefined, "2026-08-05")).toBe(0);
  });
});

describe("canGenerateRubric", () => {
  it("allows generation under the per-job daily limit", () => {
    expect(canGenerateRubric(4)).toBe(true);
    expect(canGenerateRubric(RUBRIC_GEN_PER_JOB_PER_UTC_DAY)).toBe(false);
  });

  it("uses a hard limit of 5 successful gens per UTC day", () => {
    expect(RUBRIC_GEN_PER_JOB_PER_UTC_DAY).toBe(5);
  });
});

describe("utcDayKey", () => {
  it("formats a fixed instant as YYYY-MM-DD in UTC", () => {
    expect(utcDayKey(Date.UTC(2026, 7, 5, 23, 30))).toBe("2026-08-05");
  });
});
