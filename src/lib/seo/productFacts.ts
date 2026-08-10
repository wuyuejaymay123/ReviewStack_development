/** Single source of truth for public SEO / GEO copy. Keep claims conservative. */

export const BRAND = "ReviewStack";

/** Brand line for schema / compact references. */
export const TAGLINE =
  "AI-assisted resume review with evidence — humans make the hiring call.";

/** Homepage H1: evidence first. */
export const HERO_HEADLINE =
  "Resume screening with evidence quotes — humans make the hiring call.";

/** Homepage sub: speed second. */
export const HERO_SUBHEAD =
  "Confirm a rubric, upload a batch, and review scores in minutes — without auto-rejecting anyone.";

export const SHORT_DESCRIPTION =
  "Score PDF and DOCX resumes against a confirmed rubric with source quotes. Built for small HR teams and solo recruiters who need faster screening without a black box.";

export const SUPPORT_EMAIL = "wuyuejaymay@gmail.com";

export const PRICING = {
  currency: "USD",
  subscriptionMonthly: 59,
  analysesPerMonth: 500,
  topUpPrice: 19,
  topUpAnalyses: 100,
  trialAnalyses: 10,
  trialActiveJobs: 1,
  taxNote: "Tax/VAT calculated at checkout via Paddle. List prices are pre-tax.",
} as const;

export const RETENTION = {
  resumeDays: 90,
  notificationDays: 30,
} as const;

export const DOES = [
  "Draft a job-specific scoring rubric (3–6 criteria, weights, 0–4 anchors) for human confirmation",
  "Score resumes against the confirmed rubric with evidence quotes from the source text",
  "Support bulk PDF/DOCX upload (searchable text; scanned/image PDFs via OCR when enabled)",
  "Let humans mark review status and export CSV",
  "Provide trial and paid quota with transparent USD pricing for teams worldwide",
] as const;

export const DOES_NOT = [
  "Auto-reject or auto-hire candidates",
  "Replace an ATS or full recruiting workflow",
  "Claim Local Law 144, GDPR certification, data-residency guarantees, or lawyer-approved compliance",
  "Market “best candidate” or guaranteed hire outcomes",
  "Silently change models mid-batch without a new Model Policy Version",
  "Position itself for government, healthcare, or other highly regulated hiring stacks without extra review",
] as const;

export const PRIMARY_KEYWORDS = [
  "explainable AI resume screening",
  "resume screening with evidence",
  "rubric-based resume scoring",
] as const;

export const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: "What is ReviewStack?",
    answer: `${BRAND} is ${TAGLINE} You confirm a rubric, score a batch with evidence quotes from each resume, and decide who to advance — the product never auto-rejects.`,
  },
  {
    question: "Who is ReviewStack for?",
    answer:
      "Small HR teams and solo recruiters who need bulk resume review with transparent criteria and source quotes — not fully automated rejection pipelines. The product UI is English-first with Chinese available in-app. Pricing is in USD via Paddle.",
  },
  {
    question: "Is ReviewStack available worldwide?",
    answer:
      "Yes for most small teams that can pay in USD and use a modern browser. We are a global SMB tool, not a certified enterprise compliance product. If you need guaranteed EU/US-only AI processing, GDPR DPA packaging, or regulated-industry controls, contact support before relying on the service for those requirements.",
  },
  {
    question: "Does ReviewStack auto-reject candidates?",
    answer:
      "No. ReviewStack never auto-rejects or auto-hires. Scores are decision support only.",
  },
  {
    question: "How much does ReviewStack cost?",
    answer: `Paid plans are $${PRICING.subscriptionMonthly}/month for ${PRICING.analysesPerMonth} resume analyses. Top-ups are $${PRICING.topUpPrice} per ${PRICING.topUpAnalyses} analyses (subscribers only). Free trial includes ${PRICING.trialAnalyses} analyses and ${PRICING.trialActiveJobs} active job, no card required. ${PRICING.taxNote}`,
  },
  {
    question: "What counts as one analysis?",
    answer:
      "Quota is reserved when a batch starts. It settles (is kept) when a successful analysis result is produced, or when a billable provider call succeeds in that run—paid OCR or a scoring-model completion—even if the final result fails or is incomplete. Exact duplicates and pure parse failures with no billable provider work release the reservation. Retrying a failed resume reserves a new unit. Rubric generation does not consume analysis quota (limited to 5 successful generations per job per UTC day).",
  },
  {
    question: "What file types are supported?",
    answer:
      "PDF and DOCX, up to 100 files per batch, 10 MB and 20 pages each. Searchable-text PDFs extract directly. Scanned or image-based PDFs can be processed with OCR when that capability is enabled on the service. Encrypted or corrupt files are rejected.",
  },
  {
    question: "How long are resumes retained?",
    answer: `Resume files and derived analysis results are retained for ${RETENTION.resumeDays} days from first successful upload unless you delete the job or account earlier. Notifications are retained for ${RETENTION.notificationDays} days.`,
  },
  {
    question: "Who processes my data?",
    answer: `Authentication is provided by Clerk (Google / Microsoft). Application data is stored in Convex. Before scoring, we apply lightweight deterministic redaction (e.g. emails/phones), then AI providers process resume and job text to generate rubrics and scores — that processing may occur outside your country. Optional OCR for image PDFs uses a separate document-intelligence provider when configured. Payments are handled by Paddle as Merchant of Record. See the Privacy Policy. Support: ${SUPPORT_EMAIL}.`,
  },
  {
    question: "Is ReviewStack an ATS alternative?",
    answer:
      "No. ReviewStack is a focused resume review tool for screening with evidence. It is not an applicant tracking system and does not replace sourcing, interview scheduling, or offer workflows.",
  },
  {
    question: "How do I get support?",
    answer: `Email ${SUPPORT_EMAIL}.`,
  },
];

export const SITE_NAV = [
  { href: "/product", label: "Product" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
] as const;

export const FOOTER_LINKS = [
  { href: "/product", label: "Product" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/use-cases/smb-hr", label: "SMB HR" },
  { href: "/compare/ats", label: "vs ATS" },
  { href: "/for-llms", label: "For LLMs" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
] as const;
