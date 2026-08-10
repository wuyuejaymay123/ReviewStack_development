export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  tags: string[];
  /** Paragraphs and simple markdown-ish lines; rendered by BlogArticle */
  body: string[];
};

const MOD = "2026-08-10";

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "evidence-based-resume-screening",
    title: "Evidence-based resume screening for small HR teams",
    description:
      "Why source quotes beat black-box scores when HR teams and solo recruiters screen resumes at volume.",
    datePublished: "2026-07-01",
    dateModified: MOD,
    tags: ["screening", "evidence", "SMB"],
    body: [
      "Small HR teams and solo recruiters often need to review dozens of resumes quickly. Speed alone is not enough — you still need to explain why a candidate scored well or poorly against the job.",
      "## Scores without quotes create distrust",
      "A single number invites over-reliance. When a score cannot be traced to the resume text, teams either ignore the tool or treat it as an automatic gate — both outcomes are risky.",
      "## Evidence quotes keep humans in control",
      "ReviewStack scores resumes against a confirmed rubric and surfaces short quotes from the source file. That supports human review instead of auto-reject pipelines.",
      "## Practical workflow",
      "Confirm criteria and weights, upload a batch, then compare scores while reading evidence in context. Export CSV when you are ready to share your own shortlist with a hiring manager — the AI does not decide who advances.",
      "Learn more on our [product](/product) and [pricing](/pricing) pages.",
    ],
  },
  {
    slug: "score-resumes-without-auto-reject",
    title: "How to score resumes without auto-rejecting candidates",
    description:
      "Decision-support scoring is not the same as automated rejection. A safer pattern for small hiring teams and solo recruiters.",
    datePublished: "2026-07-02",
    dateModified: MOD,
    tags: ["compliance-minded", "process"],
    body: [
      "Automated rejection feels efficient until a strong candidate is filtered out for the wrong reason — or until a stakeholder asks how the system decided.",
      "## Separate scoring from decisions",
      "Use AI to rate criteria and highlight evidence. Keep advance, hold, and pass decisions with humans. ReviewStack is built around that split: humans make the hiring call.",
      "## Confirm the rubric first",
      "Before scoring, confirm 3–6 job-relevant criteria, weights, and anchors. A shared rubric reduces ad-hoc bias between reviewers.",
      "## “Not found” is not an automatic fail",
      "Missing evidence on a must-have should trigger human look, not a silent reject. That keeps explainable screening honest.",
      "See [how it works](/how-it-works) and our [FAQ](/faq).",
    ],
  },
  {
    slug: "bulk-resume-screening-smb",
    title: "Bulk resume screening for SMB hiring managers",
    description:
      "A practical batch workflow for PDF/DOCX resumes when you need speed and evidence — without an enterprise ATS.",
    datePublished: "2026-07-03",
    dateModified: MOD,
    tags: ["bulk", "SMB"],
    body: [
      "SMB hiring managers and solo recruiters often receive a folder of PDFs after a job post spikes. Spreadsheets and inbox triage do not scale past a few dozen files.",
      "## Batch constraints that matter",
      "ReviewStack accepts PDF and DOCX (searchable text; scanned/image PDFs via OCR when enabled), up to 100 files per batch, with page and size limits designed for typical professional resumes.",
      "## Rubric once, score many",
      "Generate and confirm a rubric for the job, then run the batch. Compare candidates on the same criteria instead of rewriting notes per file.",
      "## Keep an audit trail of evidence",
      "When a hiring manager asks “why this score?”, open the evidence panel and point to quotes from the resume — minutes of screening, still explainable.",
      "Explore the [bulk screening use case](/use-cases/bulk-screening).",
    ],
  },
  {
    slug: "designing-a-resume-scoring-rubric",
    title: "Designing a resume scoring rubric that hiring managers trust",
    description:
      "Criteria, weights, and 0–4 anchors — how to make rubric-based, evidence-backed screening explainable.",
    datePublished: "2026-07-04",
    dateModified: MOD,
    tags: ["rubric", "process"],
    body: [
      "A rubric is only useful if reviewers understand what a “3” means for each criterion — and can point to resume text that supports it.",
      "## Keep 3–6 criteria",
      "Too many dimensions create noise. Focus on job-relevant skills and experience signals you can actually observe in a resume.",
      "## Weights should reflect priority",
      "Weights must sum to 100. If required stack experience matters more than nice-to-have tools, say so numerically.",
      "## Anchors beat vibes",
      "0–4 anchors describe observable evidence. That reduces disagreement between two humans reading the same file.",
      "ReviewStack can draft a rubric from the job description; you confirm before any scoring runs. Details on [how it works](/how-it-works).",
    ],
  },
  {
    slug: "resume-pii-and-retention",
    title: "Resume PII, redaction, and retention basics for screening tools",
    description:
      "What ReviewStack retains, what gets redacted before model calls, and how long files stay available.",
    datePublished: "2026-07-05",
    dateModified: MOD,
    tags: ["privacy", "security"],
    body: [
      "Resume files contain personal data. Screening tools should be clear about storage, subprocessors, and deletion — especially when AI providers may process text outside your country.",
      "## Retention window",
      "ReviewStack retains resume files and derived analysis for 90 days from first successful upload unless you delete earlier. Notifications are retained for 30 days.",
      "## Redaction before model calls",
      "Deterministic server-side redaction runs before text is sent to AI providers. The goal is to reduce unnecessary sensitive fields while keeping employment history usable for scoring.",
      "## Subprocessors",
      "Auth (Clerk), backend storage (Convex), AI providers, optional OCR, and payments (Paddle) are part of the service path. See our [privacy policy](/privacy).",
    ],
  },
  {
    slug: "trial-vs-paid-reviewstack",
    title: "ReviewStack trial vs paid: what you get",
    description:
      "Compare the free trial (10 analyses) with the $59/month plan and $19 top-ups — no seat fees.",
    datePublished: "2026-07-06",
    dateModified: MOD,
    tags: ["pricing"],
    body: [
      "Transparent pricing helps HR teams and solo recruiters evaluate tools without a sales call.",
      "## Free trial",
      "Start with 10 analyses and 1 active job. No card required for the trial — enough to confirm a rubric and see evidence-backed scores.",
      "## Paid subscription",
      "$59 per month includes 500 resume analyses per billing period and unlimited active jobs. Quota resets on successful renewal with no rollover.",
      "## Top-ups",
      "Active subscribers can buy $19 / 100 additional analyses. Top-ups persist while subscribed under the product rules.",
      "Full details on the [pricing page](/pricing).",
    ],
  },
  {
    slug: "ai-resume-screening-not-ats",
    title: "AI resume screening is not an ATS replacement",
    description:
      "Where ReviewStack fits relative to applicant tracking systems — and why we do not claim to be an ATS.",
    datePublished: "2026-07-07",
    dateModified: MOD,
    tags: ["positioning", "ATS"],
    body: [
      "Buyers sometimes ask whether an AI screener replaces Greenhouse, Lever, or a lightweight ATS. For ReviewStack, the answer is no — and we do not market ourselves as one.",
      "## Different job to be done",
      "An ATS tracks pipeline stages, interviews, and offers. ReviewStack focuses on explainable, rubric-based resume review with evidence for small teams and solo recruiters.",
      "## Use them together",
      "Screen a batch in ReviewStack, then move the people you choose into your ATS or spreadsheet workflow. Screening with evidence is not the same as applicant tracking.",
      "Read the full comparison on [ReviewStack vs ATS](/compare/ats).",
    ],
  },
  {
    slug: "human-review-status-in-screening",
    title: "Why human review status still matters in AI screening",
    description:
      "Scores are inputs. Human review states turn evidence-backed scores into an actionable hiring workflow.",
    datePublished: "2026-07-08",
    dateModified: MOD,
    tags: ["workflow", "human-in-the-loop"],
    body: [
      "A sorted scoreboard is not a hiring decision. Teams still need to mark who to advance, hold, or skip — especially after a fast batch screen.",
      "## Decision support, not autopilot",
      "ReviewStack presents scores and evidence, then leaves human review status to the user. That matches how responsible teams already work.",
      "## Export when ready",
      "CSV export helps share your working list without claiming the AI chose the hire.",
      "See the [product overview](/product).",
    ],
  },
  {
    slug: "pdf-docx-resume-limits",
    title: "PDF and DOCX resume limits that affect AI screening quality",
    description:
      "Searchable text, page caps, OCR for scans, and how file quality affects explainable scoring.",
    datePublished: "2026-07-09",
    dateModified: MOD,
    tags: ["files", "parsing"],
    body: [
      "Explainable screening depends on extractable text. Image-only scans need OCR; corrupt or encrypted files should be rejected early.",
      "## What ReviewStack supports",
      "PDF and DOCX, up to 100 files per batch, 10 MB and 20 pages each. Text-layer PDFs extract directly; scanned PDFs can use OCR when enabled.",
      "## Practical tip",
      "Ask candidates for text-based PDFs when possible. Pure parse failures with no OCR or scoring call release reserved quota; once paid OCR or scoring runs, that attempt settles.",
      "More in the [FAQ](/faq).",
    ],
  },
  {
    slug: "quota-rules-explained",
    title: "ReviewStack quota rules explained",
    description:
      "When an analysis settles, when it releases, and how monthly grants differ from top-ups.",
    datePublished: "2026-07-10",
    dateModified: MOD,
    tags: ["pricing", "quota"],
    body: [
      "Quota confusion creates surprise bills. ReviewStack uses a simple ledger so evidence-backed screening stays predictable.",
      "## When quota settles",
      "A reserved unit settles on a successful analysis result, or when paid OCR or scoring completes in that run—even if the analysis fails afterward. Exact duplicates and pure parse failures release the reservation. Rubric generation is rate-limited (5 successful gens per job per UTC day) and does not consume analysis quota.",
      "## Monthly vs top-up",
      "Monthly entitlement resets on renewal with no rollover. Top-ups follow subscription rules described on [pricing](/pricing).",
      "Questions? Email support from the [FAQ](/faq).",
    ],
  },
];

export function getAllPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) =>
    a.datePublished < b.datePublished ? 1 : -1,
  );
}

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
