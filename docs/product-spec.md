# ReviewStack Product Spec

Product: **ReviewStack**  
Audience: US SMB internal HR (single-user Account)  
UI language: English · Resume language: English  
Positioning: `AI-assisted resume review with evidence — humans make the hiring call.`

## 1. Scope

### In v1 (ship before public paid launch)

- Google / Microsoft sign-in (Clerk)
- Overview, Jobs, Rubric confirm, bulk upload, background analysis, candidate review + evidence, Human Review states, CSV export
- Trial quota, `$59/month` subscription, `$19/100` top-ups (Paddle)
- Delete flows, fixed 90-day retention, in-app notifications, founder kill switch
- Public Landing, Pricing, Product / How it works, FAQ, Terms, Privacy
- Optional read-only Demo Workspace

### Out of scope

ATS integrations, cross-job talent pool, resume chat, OCR, full recruiting workflow, annual plans / multi-tiers, invite-only beta gate, customer admin console, Figma interactive prototype.

## 2. Personas & access

- One User ↔ one Account (v1).
- Customer is data Controller / Business; platform is Processor / Service Provider.
- Founder operates kill switch via internal controls only — no customer admin, no multi-admin roles.
- Support email: `wuyuejaymay@gmail.com` (no SLA).

## 3. Core screening flow

1. Create Job Posting (title + JD paste/upload).
2. Confirm extracted JD text (editable).
3. AI drafts Scoring Rubric (3–6 criteria, weights sum 100%, 0–4 anchors).
4. HR edits cards (name, description, weight, must-haves, regenerate with diff) → **Confirm** creates immutable Scoring Rubric Version.
5. Upload Batch (staged queue, max 100 files) → reserve Quota → analyze.
6. Review candidates with evidence → set Human Review → optional CSV export.

Protected attributes never enter scoring. NYC jobs: warn + attestation, do not block. AI never auto-rejects.

## 4. Job Posting rules

| State | List default | Upload / analyze | View / export / delete |
|-------|--------------|------------------|------------------------|
| Active | Shown | Yes (if writable subscription/trial) | Yes |
| Archived | Hidden | No | Yes; can unarchive |

- Trial: max **1** Active job.
- Paid: **unlimited** Active jobs (quota limits analyses only).
- No Closed / Hired ATS states.

## 5. Files & Batch

- Formats: PDF / DOCX; max **10 MB**, **20 pages** (confirmed); magic-byte validation; text-layer extract first, OCR for image PDFs when enabled; reject encrypted/corrupt.
- Exact duplicate (same job content hash): skip, release reserved Quota.
- Account: at most **1** in-progress Batch; within batch, up to **5** concurrent resume workflows.
- Cancel: stop pending items; keep successful results; settle if a billable provider call already succeeded, else release for not-yet-started work.
- Progress: global capsule + Toast + durable Notification (no email).

## 6. Scoring & Human Review

- Model outputs criterion ratings (0–4), must-have evidence language, ≤2 quotes/criterion, short rationale, strengths/concerns, evidence coverage.
- Backend validates quotes against extracted text and computes **0–100** weighted total.
- Must-have display: clear evidence / not found / ambiguous / clear mismatch — never invent Fail from silence.
- Default candidate order: upload order; HR may re-sort.
- Human Review: Unreviewed | Needs further review | Advance | Do not proceed.
- Bulk actions: only Needs further review or Unreviewed; single-key reject forbidden.
- Rubric change → new version; re-run comparable set charges Quota again (show estimate first).

## 7. Quota & commercial behavior

See [pricing-strategy.md](./pricing-strategy.md) for numbers and unit economics.

Summary:

- Settlement: keep reserved Quota when an Analysis Result is complete **or** a Billable Provider Call succeeded (paid OCR / scoring completion)—even if the run ends failed/incomplete. Pure parse failures, duplicates, and cancel-before-work release. Retry reserves a new unit. See [ADR 0004](./adr/0004-quota-settles-on-billable-provider-success.md).
- Rubric generation: not analysis Quota; **5 successful generations per Job Posting per UTC day**.
- Trial: 10 analyses, 1 Active job, full core features.
- Paid: 500 analyses / month + optional top-ups; unlimited Active jobs.
- Post-cancel / trial exhausted: **read-only** (view, delete, CSV); no upload/analyze/rubric re-run/top-up purchase.
- Past-due after period end: **3-day full-access grace**, then read-only. Voluntary cancel at period end: no grace.

## 8. Retention & deletion

- Resume File + derived Analysis Results: **fixed 90 days** from first successful upload; re-run / view / export do not refresh.
- Settings cannot change retention; early removal = manual delete.
- Job Posting itself is not auto-deleted by the 90-day clock.
- Deletes: single resume, batch, job, or entire Account (Settings, double confirm). Cascades originals, extracts, analyses, in-flight work; keep content-free deletion receipt.
- Active Paddle subscription: Account delete UI must route user to cancel billing; deleting Account does not by itself guarantee stop of future charges.

## 9. Privacy & AI boundaries

- Deterministic server-side PII redaction before model call; strip DOB / graduation year; keep employment dates.
- No scoring on prestige proxies, gaps, or protected traits; work auth / location only when both resume and lawful rubric state them.
- Anonymous review mode (job-level): Candidate 001; temporary reveal allowed.
- Subprocessors (disclose in Privacy): OpenAI (or compatible), Paddle, Clerk, Convex, Vercel, etc.
- OpenAI: no training on API data; abuse monitoring may retain ≤30 days; ZDR not a launch blocker.
- Product analytics: funnel events only — never resume content or filenames.

## 10. Empty state & Demo

- Optional read-only Demo Workspace (synthetic); does not consume trial Quota; clearly separated from real Account data.
- Primary CTA remains “Create first job”; Demo is skippable.

## 11. Notifications

- In-app durable notifications for batch complete/fail and similar.
- Retain **30 days**; support mark-all-read and per-item delete; auto-purge after 30 days.

## 12. Kill switch

- Founder toggles `platform.writesEnabled` (env and/or internal Convex mutation).
- Off: block upload & new analysis; allow view/delete; show maintenance + support email.
- No automatic error-rate tripwire in v1.

## 13. Public go-to-market

- Public self-serve signup + subscribe; **do not label Beta** externally.
- Brand everywhere in product/marketing: ReviewStack; Paddle legal seller name per MoR rules.
- SEO / GEO: comprehensive public marketing site — see [architecture.md](./architecture.md#seo--geo-comprehensive--implemented). Indexable Landing, Product, How it works, Pricing, FAQ, About, Blog, use cases, compare, Terms, Privacy, `/for-llms`; `/app/*` noindex; `llms.txt`; AI crawlers allowed on marketing pages only.

## 14. Launch readiness

Public paid launch requires full in-scope product capability. Paddle Live requires KYC. Founder must have a stable AI + hosting payment path. Model eval suite runs in parallel and is **not** a hard gate for first paid traffic (accepted risk).

## 15. Implementation order (internal)

1. Clerk + User/Account  
2. Job + Rubric confirm  
3. Upload → parse → AI → candidates/evidence → Human Review → CSV  
4. Quota ledger + trial  
5. Paddle subscribe/top-up/webhooks/read-only + 3-day grace  
6. Marketing pages + Demo + kill switch + account delete + 90-day sweeper  
