/** Shared criterion shape used across rubric mutations. */
export type Criterion = {
  id: string;
  name: string;
  description: string;
  weight: number;
  mustHave: boolean;
  anchors: string[];
  rationale?: string;
};

export function newCriterionId() {
  return `c_${Math.random().toString(36).slice(2, 10)}`;
}

export function fallbackCriteria(): Criterion[] {
  return [
    {
      id: newCriterionId(),
      name: "Relevant experience",
      description: "Evidence of experience aligned with the role.",
      weight: 40,
      mustHave: false,
      anchors: [
        "0 — No relevant experience described",
        "1 — Tangential or unclear relevance",
        "2 — Some related experience",
        "3 — Clear, recent relevant experience",
        "4 — Deep, directly matching experience",
      ],
      rationale: "Fallback dimension when AI generation is unavailable.",
    },
    {
      id: newCriterionId(),
      name: "Core skills match",
      description: "Skills called out in the job description.",
      weight: 35,
      mustHave: true,
      anchors: [
        "0 — Required skills absent",
        "1 — Mentions only loosely related skills",
        "2 — Partial skill overlap",
        "3 — Most required skills evidenced",
        "4 — Full skill match with concrete proof",
      ],
      rationale: "Fallback dimension when AI generation is unavailable.",
    },
    {
      id: newCriterionId(),
      name: "Impact & outcomes",
      description: "Concrete results and ownership signals.",
      weight: 25,
      mustHave: false,
      anchors: [
        "0 — Duties only, no outcomes",
        "1 — Vague claims without proof",
        "2 — Some measurable outcomes",
        "3 — Clear impact with metrics or scope",
        "4 — Strong, repeated high-impact outcomes",
      ],
      rationale: "Fallback dimension when AI generation is unavailable.",
    },
  ];
}

export function normalizeWeights(criteria: Criterion[]): Criterion[] {
  const sum = criteria.reduce((s, c) => s + c.weight, 0);
  if (sum === 100) return criteria;
  if (sum <= 0) {
    const even = Math.floor(100 / criteria.length);
    let rem = 100 - even * criteria.length;
    return criteria.map((c, i) => ({
      ...c,
      weight: even + (i < rem ? 1 : 0),
    }));
  }
  let allocated = 0;
  const scaled = criteria.map((c, i) => {
    if (i === criteria.length - 1) {
      return { ...c, weight: 100 - allocated };
    }
    const w = Math.max(1, Math.round((c.weight / sum) * 100));
    allocated += w;
    return { ...c, weight: w };
  });
  return scaled;
}
