/** Successful rubric generations allowed per Job Posting per UTC day (ADR 0004). */
export const RUBRIC_GEN_PER_JOB_PER_UTC_DAY = 5;

export function utcDayKey(ms = Date.now()): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Count of successful gens attributed to `todayKey` (resets when day changes). */
export function rubricGenUsedOnDay(
  dayKey: string | undefined,
  count: number | undefined,
  todayKey: string,
): number {
  return dayKey === todayKey ? (count ?? 0) : 0;
}

export function canGenerateRubric(
  used: number,
  limit = RUBRIC_GEN_PER_JOB_PER_UTC_DAY,
): boolean {
  return used < limit;
}
