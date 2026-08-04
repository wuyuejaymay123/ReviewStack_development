"use node";

import { createHash } from "crypto";
import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import mammoth from "mammoth";
import {
  createJsonCompletion,
  provisionalScoringModel,
} from "./lib/aiProvider";
import { parseModelJson } from "./lib/jsonParse";
import {
  computeTotalScore,
  quoteExistsInSource,
  redactResumeText,
} from "./lib/scoring";

// Import lib entry directly — package root runs debug PDF when module.parent is unset (Convex bundle).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse/lib/pdf-parse.js") as (
  data: Buffer,
) => Promise<{ text: string; numpages?: number }>;

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 20;
const MAX_INPUT_CHARS = 120_000;

async function parseFile(
  bytes: Buffer,
  fileName: string,
): Promise<{ text: string; pageCount: number }> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf") || bytes.subarray(0, 4).toString() === "%PDF") {
    let parsed: { text: string; numpages?: number };
    try {
      parsed = await pdfParse(bytes);
    } catch (err) {
      const detail = err instanceof Error ? err.message : "parse error";
      throw new Error(
        `PDF could not be read (${detail}). Use a text-based PDF or DOCX — image-only/scanned PDFs are not supported.`,
      );
    }
    const pageCount = parsed.numpages ?? 0;
    if (pageCount > MAX_PAGES) {
      throw new Error(`PDF exceeds ${MAX_PAGES} pages`);
    }
    const text = (parsed.text ?? "").trim();
    if (!text) {
      throw new Error("PDF has no extractable text (OCR not supported)");
    }
    return { text, pageCount };
  }
  if (lower.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ buffer: bytes });
    const text = (result.value ?? "").trim();
    if (!text) {
      throw new Error("DOCX has no extractable text");
    }
    // Approximate pages ~3000 chars
    const pageCount = Math.max(1, Math.ceil(text.length / 3000));
    if (pageCount > MAX_PAGES) {
      throw new Error(`Document exceeds ~${MAX_PAGES} pages`);
    }
    return { text, pageCount };
  }
  throw new Error("Only PDF and DOCX are supported");
}

const scoreSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    criteria: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          criterionId: { type: "string" },
          rating: { type: "number" },
          mustHaveStatus: {
            type: "string",
            enum: [
              "clear_evidence",
              "not_found",
              "ambiguous",
              "clear_mismatch",
              "not_applicable",
            ],
          },
          quotes: { type: "array", items: { type: "string" }, maxItems: 2 },
          rationale: { type: "string" },
        },
        required: [
          "criterionId",
          "rating",
          "mustHaveStatus",
          "quotes",
          "rationale",
        ],
      },
    },
    strengths: { type: "array", items: { type: "string" }, maxItems: 3 },
    concerns: { type: "array", items: { type: "string" }, maxItems: 3 },
    evidenceCoverage: {
      type: "string",
      enum: ["complete", "partial", "limited"],
    },
    missingItems: { type: "array", items: { type: "string" } },
  },
  required: [
    "criteria",
    "strengths",
    "concerns",
    "evidenceCoverage",
    "missingItems",
  ],
} as const;

export const processResume = internalAction({
  args: { resumeFileId: v.id("resumeFiles") },
  handler: async (ctx, args) => {
    const payload = await ctx.runQuery(internal.screeningInternal.getProcessPayload, {
      resumeFileId: args.resumeFileId,
    });
    if (!payload) return;
    if (payload.resume.status !== "uploaded") return;

    try {
      await ctx.runMutation(internal.screening.markStatus, {
        resumeFileId: args.resumeFileId,
        status: "parsing",
      });

      if (!payload.resume.storageId) {
        throw new Error("Missing file storage");
      }
      const blob = await ctx.storage.get(payload.resume.storageId);
      if (!blob) throw new Error("File not found in storage");
      const ab = await blob.arrayBuffer();
      if (ab.byteLength > MAX_BYTES) {
        throw new Error("File exceeds 10 MB");
      }
      const bytes = Buffer.from(ab);
      const contentHash = createHash("sha256").update(bytes).digest("hex");

      const claim = await ctx.runMutation(internal.screening.claimContentHash, {
        resumeFileId: args.resumeFileId,
        contentHash,
      });
      if (claim.outcome === "canceled" || claim.outcome === "missing") {
        return;
      }
      if (claim.outcome === "duplicate") {
        await ctx.runMutation(internal.screening.onResumeTerminal, {
          resumeFileId: args.resumeFileId,
          outcome: "duplicate",
          contentHash,
        });
        return;
      }
      if (claim.outcome === "already_terminal") {
        return;
      }

      const { text, pageCount } = await parseFile(
        bytes,
        payload.resume.fileName,
      );
      if (text.length > MAX_INPUT_CHARS) {
        throw new Error("Extracted text too long to score safely");
      }

      const textBlob = new Blob([text], { type: "text/plain" });
      const extractedTextStorageId = await ctx.storage.store(textBlob);

      await ctx.runMutation(internal.screening.markStatus, {
        resumeFileId: args.resumeFileId,
        status: "scoring",
      });

      const redacted = redactResumeText(text);
      const rubricJson = JSON.stringify(
        payload.rubric.criteria.map(
          (c: {
            id: string;
            name: string;
            description: string;
            weight: number;
            mustHave: boolean;
            anchors: string[];
          }) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          weight: c.weight,
          mustHave: c.mustHave,
          anchors: c.anchors,
        }),
        ),
      );

      const completion = await createJsonCompletion({
        model: provisionalScoringModel(),
        schemaName: "resume_score",
        schema: scoreSchema as unknown as Record<string, unknown>,
        maxTokens: 4500,
        messages: [
          {
            role: "system",
            content: `You score a redacted resume against a confirmed rubric.
Rules:
- Use only evidence present in the resume text.
- Each quote must be a short verbatim substring of the resume.
- Ratings are integers 0–4 matching the anchors.
- mustHaveStatus: clear_evidence | not_found | ambiguous | clear_mismatch | not_applicable.
- Do not invent Shortlist/Reject decisions.
- Ignore names, contact info, schools-as-prestige, career gaps as penalties.
- English output.`,
          },
          {
            role: "user",
            content: `Rubric:\n${rubricJson}\n\nResume text:\n${redacted}`,
          },
        ],
      });

      const parsed = parseModelJson<{
        criteria: Array<{
          criterionId: string;
          rating: number;
          mustHaveStatus:
            | "clear_evidence"
            | "not_found"
            | "ambiguous"
            | "clear_mismatch"
            | "not_applicable";
          quotes: string[];
          rationale: string;
        }>;
        strengths: string[];
        concerns: string[];
        evidenceCoverage: "complete" | "partial" | "limited";
        missingItems: string[];
      }>(completion.content);

      const criteriaOut = parsed.criteria.map((c) => {
        const quotes = (c.quotes ?? [])
          .map((q) => q.trim())
          .filter((q) => q && quoteExistsInSource(q, text))
          .slice(0, 2);
        return {
          criterionId: c.criterionId,
          rating: Math.min(4, Math.max(0, Math.round(c.rating))),
          mustHaveStatus: c.mustHaveStatus,
          quotes,
          rationale: c.rationale?.slice(0, 500) ?? "",
        };
      });

      const totalScore = computeTotalScore(
        payload.rubric.criteria,
        criteriaOut,
      );

      await ctx.runMutation(internal.screening.onResumeTerminal, {
        resumeFileId: args.resumeFileId,
        outcome: "scored",
        contentHash,
        pageCount,
        extractedTextStorageId,
        result: {
          modelPolicyVersion: `provisional-score:${completion.model}`,
          totalScore,
          criteria: criteriaOut,
          strengths: (parsed.strengths ?? []).slice(0, 3),
          concerns: (parsed.concerns ?? []).slice(0, 3),
          evidenceCoverage: parsed.evidenceCoverage ?? "partial",
          missingItems: (parsed.missingItems ?? []).slice(0, 8),
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Processing failed";
      await ctx.runMutation(internal.screening.onResumeTerminal, {
        resumeFileId: args.resumeFileId,
        outcome: "failed",
        errorMessage: message,
      });
    }
  },
});

/** Public wrapper unused — processResume is scheduled internally. */
export const ping = action({
  args: {},
  handler: async () => ({ ok: true }),
});
