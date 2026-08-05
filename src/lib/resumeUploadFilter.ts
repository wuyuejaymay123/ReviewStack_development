export type ResumeFileMeta = {
  name: string;
  size: number;
  type: string;
};

export type ResumePickResult =
  | { ok: true; files: ResumeFileMeta[] }
  | { ok: false; errorKey: string; errorParams?: Record<string, string> };

const MAX_FILES = 100;
const MAX_BYTES = 10 * 1024 * 1024;

/** Validate and accept resume files for one batch (no silent truncation). */
export function pickResumeFilesForBatch(
  files: ResumeFileMeta[],
): ResumePickResult {
  const allowed: ResumeFileMeta[] = [];
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
      return {
        ok: false,
        errorKey: "job.rejectType",
        errorParams: { name: file.name },
      };
    }
    if (file.size > MAX_BYTES) {
      return {
        ok: false,
        errorKey: "job.rejectSize",
        errorParams: { name: file.name },
      };
    }
    if (!file.size && !file.type) {
      return { ok: false, errorKey: "job.rejectFolder" };
    }
    allowed.push(file);
  }
  if (allowed.length === 0) {
    return { ok: false, errorKey: "job.rejectEmpty" };
  }
  if (allowed.length > MAX_FILES) {
    return { ok: false, errorKey: "job.rejectTooMany" };
  }
  return { ok: true, files: allowed };
}
