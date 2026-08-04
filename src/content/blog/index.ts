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

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "evidence-based-resume-screening",
    title: "Evidence-based resume screening for small HR teams",
    description:
      "Why source quotes beat black-box scores when SMB HR teams screen resumes at volume.",
    datePublished: "2026-07-01",
    tags: ["screening", "evidence", "SMB"],
    body: [
      "Small HR teams often need to review dozens of resumes quickly. Speed alone is not enough — hiring managers need to explain why a candidate scored well or poorly against the job.",
      "## Scores without quotes create distrust",
      "A single number invites over-reliance. When a score cannot be traced to the resume text, teams either ignore the tool or treat it as an automatic gate — both outcomes are risky.",
      "## Evidence quotes keep humans in control",
      "ReviewStack scores resumes against a confirmed rubric and surfaces short quotes from the source file. That supports human review instead of auto-reject pipelines.",
      "## Practical workflow",
      "Confirm criteria and weights, upload a batch, then sort by score while reading evidence in context. Export CSV when you are ready to share a shortlist.",
      "Learn more on our [product](/product) and [pricing](/pricing) pages.",
    ],
  },
  {
    slug: "score-resumes-without-auto-reject",
    title: "How to score resumes without auto-rejecting candidates",
    description:
      "Decision-support scoring is not the same as automated rejection. Here is a safer pattern for small hiring teams.",
    datePublished: "2026-07-02",
    tags: ["compliance-minded", "process"],
    body: [
      "Automated rejection feels efficient until a strong candidate is filtered out for the wrong reason — or until a stakeholder asks how the system decided.",
      "## Separate scoring from decisions",
      "Use AI to rate criteria and highlight evidence. Keep shortlist, interview, and reject decisions with humans. ReviewStack is built around that split: humans make the hiring call.",
      "## Confirm the rubric first",
      "Before scoring, confirm 3–6 job-relevant criteria, weights, and anchors. A shared rubric reduces ad-hoc bias between reviewers.",
      "## Document what you did not automate",
      "Be explicit that the product does not auto-reject. That clarity helps internal policy discussions and vendor reviews.",
      "See [how it works](/how-it-works) and our [FAQ](/faq).",
    ],
  },
  {
    slug: "bulk-resume-screening-smb",
    title: "Bulk resume screening for SMB hiring managers",
    description:
      "A practical batch workflow for PDF/DOCX resumes when you do not have an enterprise recruiting stack.",
    datePublished: "2026-07-03",
    tags: ["bulk", "SMB"],
    body: [
      "SMB hiring managers often receive a zip of PDFs after a job post spikes. Spreadsheets and inbox triage do not scale past a few dozen files.",
      "## Batch constraints that matter",
      "ReviewStack accepts PDF and DOCX (searchable text; scanned/image PDFs via OCR when enabled), up to 100 files per batch, with page and size limits designed for typical professional resumes.",
      "## Rubric once, score many",
      "Generate and confirm a rubric for the job, then run the batch. Compare candidates on the same criteria instead of rewriting notes per file.",
      "## Keep an audit trail of evidence",
      "When a hiring manager asks “why this score?”, open the evidence panel and point to quotes from the resume.",
      "Explore the [bulk screening use case](/use-cases/bulk-screening).",
    ],
  },
  {
    slug: "designing-a-resume-scoring-rubric",
    title: "Designing a resume scoring rubric that hiring managers trust",
    description:
      "Criteria, weights, and 0–4 anchors — how to make rubric-based screening explainable.",
    datePublished: "2026-07-04",
    tags: ["rubric", "process"],
    body: [
      "A rubric is only useful if reviewers understand what a “3” means for each criterion.",
      "## Keep 3–6 criteria",
      "Too many dimensions create noise. Focus on job-relevant skills and experience signals you can actually observe in a resume.",
      "## Weights should reflect priority",
      "Weights must sum to 100. If “required stack experience” matters more than “nice-to-have tools,” say so numerically.",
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
    tags: ["privacy", "security"],
    body: [
      "Resume files contain personal data. Screening tools should be clear about storage, subprocessors, and deletion.",
      "## Retention window",
      "ReviewStack retains resume files and derived analysis for 90 days from first successful upload unless you delete earlier. Notifications are retained for 30 days.",
      "## Redaction before model calls",
      "Deterministic server-side redaction runs before text is sent to AI providers. The goal is to reduce unnecessary sensitive fields while keeping employment history usable for scoring.",
      "## Subprocessors",
      "Auth (Clerk), backend storage (Convex), AI providers (which may process text outside your country), optional OCR, and payments (Paddle) are part of the service path. See our [privacy policy](/privacy).",
    ],
  },
  {
    slug: "trial-vs-paid-reviewstack",
    title: "ReviewStack trial vs paid: what you get",
    description:
      "Compare the free trial (10 analyses) with the $59/month plan and $19 top-ups.",
    datePublished: "2026-07-06",
    tags: ["pricing"],
    body: [
      "Transparent pricing helps teams evaluate tools without a sales call.",
      "## Free trial",
      "Start with 10 analyses and 1 active job. No card required for the trial.",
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
      "Where ReviewStack fits relative to applicant tracking systems — and what it deliberately does not do.",
    datePublished: "2026-07-07",
    tags: ["positioning", "ATS"],
    body: [
      "Buyers sometimes ask whether an AI screener replaces Greenhouse, Lever, or a lightweight ATS. For ReviewStack, the answer is no.",
      "## Different job to be done",
      "An ATS tracks pipeline stages, interviews, and offers. ReviewStack focuses on rubric-based resume review with evidence for small teams.",
      "## Use them together",
      "Screen a batch in ReviewStack, then move shortlisted candidates into your ATS or spreadsheet workflow.",
      "Read the full comparison on [ReviewStack vs ATS](/compare/ats).",
    ],
  },
  {
    slug: "human-review-status-in-screening",
    title: "Why human review status still matters in AI screening",
    description:
      "Scores are inputs. Human review states turn a ranked list into an actionable hiring workflow.",
    datePublished: "2026-07-08",
    tags: ["workflow", "human-in-the-loop"],
    body: [
      "A sorted scoreboard is not a hiring decision. Teams still need to mark who to advance, hold, or skip.",
      "## Decision support, not autopilot",
      "ReviewStack presents scores and evidence, then leaves human review status to the user. That matches how responsible teams already work.",
      "## Export when ready",
      "CSV export helps share a shortlist without claiming the AI chose the hire.",
      "See the [product overview](/product).",
    ],
  },
  {
    slug: "pdf-docx-resume-limits",
    title: "PDF and DOCX resume limits that affect AI screening quality",
    description:
      "Searchable text, page caps, and why OCR-free screening still covers most professional resumes.",
    datePublished: "2026-07-09",
    tags: ["files", "parsing"],
    body: [
      "Model quality depends on extractable text. Image-only scans without OCR will fail parsing.",
      "## What v1 supports",
      "PDF and DOCX, searchable text, up to 100 files per batch, 10 MB and 20 pages each.",
      "## Practical tip",
      "Ask candidates for text-based PDFs when possible. If a file fails to parse, ReviewStack does not consume analysis quota for that failure path.",
      "More in the [FAQ](/faq).",
    ],
  },
  {
    slug: "quota-rules-explained",
    title: "ReviewStack quota rules explained",
    description:
      "What consumes an analysis credit, what does not, and how monthly grants differ from top-ups.",
    datePublished: "2026-07-10",
    tags: ["pricing", "quota"],
    body: [
      "Quota confusion creates surprise bills. ReviewStack uses a simple ledger.",
      "## One successful result = one analysis",
      "Exact duplicates, parse failures, and invalid results do not charge. Rubric generation is rate-limited but does not consume analysis quota.",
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
