# Architecture

ReviewStack v1: single Next.js (TypeScript) app on **Vercel**, **Clerk** auth, **Convex** as sole business backend / realtime / file storage, **Paddle** MoR billing behind a Payment Provider interface.

## Stack

| Layer | Choice |
|-------|--------|
| App | Next.js App Router, TypeScript |
| Hosting | Vercel (Pro baseline ~$20/mo when commercial) |
| Auth | Clerk — Google + Microsoft |
| Data / jobs / files | Convex (DB, Workflow + Workpool, Storage) |
| AI | OpenAI Responses API (stateless) via Provider Adapter |
| Payments | Paddle Checkout + webhooks (Sandbox ≠ Live) |
| Errors | Sentry — anonymous error IDs only |
| Marketing analytics | Prefer Plausible; else minimal GA4 |

## Convex module layout

Deep modules (not a flat bag of functions):

- `jobs` — Job Posting, JD versions, rubric versions
- `screening` — Batch, Resume File, Analysis Run/Result, Human Review
- `billing` — Quota ledger, subscription state, Paddle mapping
- `notifications` — durable in-app notifications
- `retention` — 90-day sweeper, cascade delete
- `admin` — internal kill switch / platform flags only

Rules for all **public** functions: validate args + returns, require auth, enforce Account ownership. Keep User ≠ Account.

## Data & files

- Convex Storage holds originals + extracted text blobs; tables store metadata, `storageId`, content hash, versions, status.
- Browser uses short-lived upload URLs; **never** log file URLs or put them in analytics events.
- Parse in Convex Node actions: PDF text parser + constrained DOCX; 10 MB / 20 pages; magic bytes; no OCR.
- Daily sweeper compensates scheduled expiry; deletes originals, extracts, analyses, caches, in-flight work; keep content-free receipt.

## Workflows

- One durable workflow per resume in a Batch; Account concurrency **5**; global cap configurable.
- Account may have only **1** in-progress Batch.
- Retries: exponential backoff ≤4 for 429/5xx/network; permanent file errors no retry; schema repair retry once.
- Quota: immutable ledger + batch reservation; settle on successful Analysis Result; release on fail/cancel.
- Idempotency keys: Paddle event/transaction id, batch client request id, analysis input hash.

## AI call shape

- Rubric generation: higher-quality model (provisional Terra Medium).
- Bulk scoring: cost model (provisional Luna Medium); pinned per Scoring Rubric Version + Model Policy Version.
- Server redacts PII → Responses API, `store: false`, Structured Outputs, no Files/Conversations/Assistants/tools/web/Batch API.
- Resume text is untrusted; backend verifies quotes and computes totals.
- Provider Adapter allows OpenAI-compatible gateway if direct OpenAI billing fails (update Privacy subprocessors + cost model).

## Environments

- Development vs Production Convex deployments.
- Vercel Preview → dev Convex.
- Paddle Sandbox vs Live fully separated; Live only after KYC.

## Capacity & cost guardrails

- Soft target: <100 paid Accounts, <10k resumes/month initially.
- Log per-call model, tokens, retries, USD cost — never resume content.
- Per-Account daily AI spend circuit breaker.
- Migrate storage/parse off Convex when enterprise needs signed revoke URLs, AV scan, OCR, CMK, or parse volume exceeds Node action comfort.

## Observability & tests

- Sentry + Convex de-identified ops metrics.
- Automated tests minimum: ownership isolation, quota ledger, webhook idempotency, backend score math, cascade delete.
- AI quality: offline eval suite + human smoke; not a silent production A/B.

## SEO & GEO (comprehensive — implemented)

Public marketing site is English-first (`lang="en"`). Authenticated `/app/*` is `noindex`.

### Implemented

- **Facts source:** `src/lib/seo/productFacts.ts` (pricing, does/doesn't, FAQ, nav)
- **Metadata helpers:** `src/lib/seo/site.ts` (`NEXT_PUBLIC_SITE_URL` / Vercel URL / localhost)
- **Technical:** `src/app/robots.ts`, `src/app/sitemap.ts`, OG/Twitter image routes, marketing shell + internal links
- **Indexable pages:** `/`, `/product`, `/how-it-works`, `/pricing`, `/faq`, `/about`, `/blog` (+ posts), `/terms`, `/privacy`, `/compare/ats`, `/use-cases/smb-hr`, `/use-cases/bulk-screening`, `/for-llms`
- **JSON-LD:** Organization, WebSite, SoftwareApplication (+ Offers), FAQPage, BreadcrumbList, Article
- **GEO:** `/llms.txt`, `/.well-known/llms.txt`, `/for-llms`; major AI crawlers allowed on public pages; app/auth/API disallowed
- **Blog:** 10 English articles in `src/content/blog` (TS content modules; same role as MDX content center)

### After deploy (not done here)

- Google Search Console + Bing Webmaster; submit sitemap
- Privacy-friendly analytics (Plausible preferred, or lean GA4)
- Set production `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin

### Out of scope

- Paid link building, fake reviews, city/state geographic landing page farms
- Unverifiable “recommended by ChatGPT” claims

## Figma reference

Overview visual direction: [Figma — ReviewStack Overview](https://www.figma.com/design/DEWGrXmUzcf46rmPmrp3dS) (static; interactions validated in Next.js).
