import { describe, expect, it } from "vitest";
import { pickResumeFilesForBatch } from "../src/lib/resumeUploadFilter";

describe("pickResumeFilesForBatch", () => {
  it("rejects more than 100 files without truncating", () => {
    const files = Array.from({ length: 101 }, (_, i) => ({
      name: `r${i}.pdf`,
      size: 1000,
      type: "application/pdf",
    }));
    const result = pickResumeFilesForBatch(files);
    expect(result).toEqual({ ok: false, errorKey: "job.rejectTooMany" });
  });

  it("accepts a valid pdf under the size limit", () => {
    const result = pickResumeFilesForBatch([
      { name: "Sam.pdf", size: 1200, type: "application/pdf" },
    ]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.files).toHaveLength(1);
      expect(result.files[0].name).toBe("Sam.pdf");
    }
  });
});
