# Convex-first serverless stack

We ship ReviewStack as a single Next.js app on Vercel with Convex as the only business backend (data, realtime, workflows, file storage) and Clerk for Google/Microsoft auth.

**Why:** fastest path to a paid single-player HR tool without operating servers, queues, or a separate DB. Convex Workflow + Workpool covers per-resume durability and concurrency limits we need for 100-file batches.

**Trade-offs:** Convex Storage is good enough for v1 short-lived resume files but is not an enterprise document vault (revocable signed URLs, AV scanning). Node actions for PDF/DOCX parsing are capped by size/time — we reject oversize and defer OCR. If enterprise requirements or volume exceed that boundary, migrate files to R2/S3 and parsing to an isolated worker without rewriting product modules.

**Status:** accepted
