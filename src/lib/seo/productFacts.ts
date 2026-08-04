/** Single source of truth for public SEO / GEO copy. Keep claims conservative. */

export const BRAND = "ReviewStack";

export const TAGLINE =
  "AI-assisted resume review with evidence — humans make the hiring call.";

export const SHORT_DESCRIPTION =
  "Upload resumes, score them against a confirmed rubric, and review quotes from the source — without auto-rejecting candidates.";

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
  "AI resume screening for small HR teams",
  "resume review with evidence",
  "bulk resume scoring",
] as const;

export const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: "What is ReviewStack?",
    answer: `${BRAND} is ${TAGLINE} It helps small HR teams score resumes against a confirmed rubric and review evidence quotes — humans always make the hiring call.`,
  },
  {
    question: "Who is ReviewStack for?",
    answer:
      "Small HR teams and hiring managers worldwide who need bulk resume review with transparent criteria and source quotes — not fully automated rejection pipelines. The product UI is English-first with Chinese available in-app. Pricing is in USD via Paddle.",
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
      "One successful analysis result equals one quota use. Exact duplicates, parse failures, and runs with no valid result do not consume quota. A successful rubric re-run that produces a new result consumes quota again. Rubric generation itself does not consume analysis quota.",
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
