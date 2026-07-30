/**
 * One-off autotest: confirm path already done in UI; upload PDF + poll score.
 * Usage: node scripts/autotest-score.mjs
 */
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnvLocal() {
  const env = {};
  for (const line of readFileSync(resolve(root, ".env.local"), "utf8").split(
    "\n",
  )) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return env;
}

const env = loadEnvLocal();
const clerkSecret = env.CLERK_SECRET_KEY;
const convexUrl = env.NEXT_PUBLIC_CONVEX_URL;
const jobId = process.argv[2];
const userId = process.argv[3];

if (!clerkSecret || !convexUrl || !jobId || !userId) {
  console.error(
    "Usage: node scripts/autotest-score.mjs <jobPostingId> <clerkUserId>",
  );
  process.exit(1);
}

async function clerk(path, body) {
  const res = await fetch(`https://api.clerk.com/v1${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${clerkSecret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Clerk ${path}: ${res.status} ${text}`);
  return JSON.parse(text);
}

const session = await clerk("/sessions", { user_id: userId });
// Prefer named template path — matches Convex OIDC app_id=convex
const tokenRes = await clerk(`/sessions/${session.id}/tokens/convex`, {});
const jwt = tokenRes.jwt;
if (!jwt) throw new Error("No convex JWT from Clerk");

const client = new ConvexHttpClient(convexUrl);
client.setAuth(jwt);

const pdfPath = resolve(root, "tmp-autotest-resume.docx");
const bytes = readFileSync(pdfPath);

const uploadUrl = await client.mutation(anyApi.screening.generateUploadUrl, {});
const upload = await fetch(uploadUrl, {
  method: "POST",
  headers: {
    "Content-Type":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  body: bytes,
});
if (!upload.ok) throw new Error(`Upload failed: ${upload.status}`);
const { storageId } = await upload.json();

const batch = await client.mutation(anyApi.screening.startBatch, {
  jobPostingId: jobId,
  clientRequestId: `autotest_${Date.now()}`,
  files: [{ storageId, fileName: "tmp-autotest-resume.docx" }],
});

console.log("BATCH", JSON.stringify(batch));

for (let i = 0; i < 40; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  const rows = await client.query(anyApi.screening.listByJob, {
    jobPostingId: jobId,
  });
  const row = [...(rows ?? [])]
    .filter((r) => r.fileName?.includes("autotest-resume.docx"))
    .sort((a, b) => (b.uploadedAt ?? 0) - (a.uploadedAt ?? 0))[0];
  console.log(
    `poll ${i + 1}: files=${rows?.length ?? 0} status=${row?.status} score=${row?.totalScore ?? "-"} err=${row?.errorMessage ?? ""}`,
  );
  if (row && (row.status === "scored" || row.status === "failed")) {
    const detail = await client.query(anyApi.screening.getCandidate, {
      resumeFileId: row._id,
    });
    console.log(
      "RESULT",
      JSON.stringify(
        {
          status: row.status,
          fileName: row.fileName,
          totalScore: detail?.result?.totalScore,
          evidenceCoverage: detail?.result?.evidenceCoverage,
          criteria: detail?.result?.criteria?.map((c) => ({
            id: c.criterionId,
            rating: c.rating,
            quotes: c.quotes?.slice(0, 2),
          })),
          error: detail?.resume?.errorMessage,
        },
        null,
        2,
      ),
    );
    process.exit(row.status === "scored" ? 0 : 2);
  }
}

console.error("TIMEOUT waiting for score");
process.exit(3);
