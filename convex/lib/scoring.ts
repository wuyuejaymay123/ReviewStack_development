/** Lightweight deterministic redaction before sending resume text to the model. */
export function redactResumeText(input: string): string {
  let text = input;
  // Emails
  text = text.replace(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    "[EMAIL]",
  );
  // Phone-like (skip YYYY-YYYY employment ranges)
  text = text.replace(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}/g,
    (match) =>
      /^(?:19|20)\d{2}\s*[-./]\s*(?:19|20)\d{2}$/.test(match.trim())
        ? match
        : "[PHONE]",
  );
  // Likely DOB patterns
  text = text.replace(
    /\b(?:0?[1-9]|1[0-2])[\/\-.](?:0?[1-9]|[12]\d|3[01])[\/\-.](?:19|20)\d{2}\b/g,
    "[DATE]",
  );
  text = text.replace(
    /\b(?:19|20)\d{2}[\/\-.](?:0?[1-9]|1[0-2])[\/\-.](?:0?[1-9]|[12]\d|3[01])\b/g,
    "[DATE]",
  );
  // Graduation year mentions
  text = text.replace(
    /\b(graduated|class of|alumni)\s+(?:in\s+)?((?:19|20)\d{2})\b/gi,
    "$1 [YEAR]",
  );
  // Collapse whitespace
  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  return text.trim();
}

export function quoteExistsInSource(quote: string, source: string): boolean {
  const norm = (s: string) =>
    s.toLowerCase().replace(/\s+/g, " ").trim();
  return norm(source).includes(norm(quote));
}

/** Accept quotes that appear in raw or redacted text (model sees redacted). */
export function filterEvidenceQuotes(
  quotes: string[],
  sourceText: string,
  redactedText: string,
  max = 2,
): string[] {
  return quotes
    .map((q) => q.trim())
    .filter(
      (q) =>
        Boolean(q) &&
        (quoteExistsInSource(q, sourceText) ||
          quoteExistsInSource(q, redactedText)),
    )
    .slice(0, max);
}

/** Every rubric criterion must have a scored row with a matching id. */
export function scoredCriteriaComplete(
  rubricCriterionIds: string[],
  scoredCriterionIds: string[],
): boolean {
  if (rubricCriterionIds.length === 0) return false;
  const scored = new Set(scoredCriterionIds);
  return rubricCriterionIds.every((id) => scored.has(id));
}

export function computeTotalScore(
  criteria: Array<{ id: string; weight: number }>,
  ratings: Array<{ criterionId: string; rating: number }>,
): number {
  let total = 0;
  for (const c of criteria) {
    const r = ratings.find((x) => x.criterionId === c.id);
    const rating = r ? Math.min(4, Math.max(0, r.rating)) : 0;
    total += (rating / 4) * c.weight;
  }
  return Math.round(total);
}
