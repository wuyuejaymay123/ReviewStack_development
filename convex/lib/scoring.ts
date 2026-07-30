/** Lightweight deterministic redaction before sending resume text to the model. */
export function redactResumeText(input: string): string {
  let text = input;
  // Emails
  text = text.replace(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    "[EMAIL]",
  );
  // Phone-like
  text = text.replace(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}/g,
    "[PHONE]",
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
