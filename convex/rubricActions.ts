"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import {
  createJsonCompletion,
  provisionalRubricModel,
} from "./lib/aiProvider";
import { parseModelJson } from "./lib/jsonParse";
import { normalizeWeights, newCriterionId, Criterion } from "./lib/rubric";

type GenerateResult =
  | { ok: true; rubricId: Id<"scoringRubricVersions"> }
  | { ok: false; error: string };

type RubricGenPayload = {
  rubricId: Id<"scoringRubricVersions">;
  title: string;
  jdText: string;
};

const rubricSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    warnings: {
      type: "array",
      items: { type: "string" },
      description:
        "Protected or unlawful criteria found in the JD that were excluded",
    },
    criteria: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          description: { type: "string" },
          weight: { type: "number" },
          mustHave: { type: "boolean" },
          anchors: {
            type: "array",
            minItems: 5,
            maxItems: 5,
            items: { type: "string" },
          },
          rationale: { type: "string" },
        },
        required: [
          "name",
          "description",
          "weight",
          "mustHave",
          "anchors",
          "rationale",
        ],
      },
    },
  },
  required: ["warnings", "criteria"],
} as const;

export const generateForJob = action({
  args: {
    jobPostingId: v.id("jobPostings"),
  },
  handler: async (ctx, args): Promise<GenerateResult> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const payload = (await ctx.runQuery(
      internal.jobsInternal.getForRubricGen,
      {
        jobPostingId: args.jobPostingId,
        clerkUserId: identity.subject,
      },
    )) as RubricGenPayload;

    try {
      await ctx.runMutation(internal.jobsInternal.markRubricGenerating, {
        rubricId: payload.rubricId,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Generation failed";
      return { ok: false as const, error: message };
    }

    try {
      const jdTrimmed =
        payload.jdText.length > 6000
          ? `${payload.jdText.slice(0, 6000)}\n…[truncated]`
          : payload.jdText;

      const result = await createJsonCompletion({
        model: provisionalRubricModel(),
        schemaName: "scoring_rubric",
        schema: rubricSchema as unknown as Record<string, unknown>,
        maxTokens: 8192,
        messages: [
          {
            role: "system",
            content: `You create hiring scoring rubrics for SMB roles.
Rules:
- Output exactly 3–5 job-relevant criteria (prefer 4).
- Weights: positive numbers; will be normalized to 100.
- Each criterion: name (≤40 chars), description (≤120 chars), rationale (≤80 chars).
- anchors: exactly 5 short strings for ratings 0–4; each ≤90 characters. Format: "0 — …", "1 — …", etc.
- No protected characteristics or prestige proxies.
- If JD asks for unlawful filters, omit them and put a short note in warnings[].
- mustHave=true only for hard requirements evidencable on a resume.
- English only. Prefer short, compact JSON — do not pad text.`,
          },
          {
            role: "user",
            content: `Job title: ${payload.title}\n\nJob description:\n${jdTrimmed}`,
          },
        ],
      });

      const parsed = parseModelJson<{
        warnings?: string[];
        criteria: Array<{
          name: string;
          description: string;
          weight: number;
          mustHave: boolean;
          anchors: string[];
          rationale?: string;
        }>;
      }>(result.content);

      if (!Array.isArray(parsed.criteria)) {
        throw new Error("Model JSON missing criteria array");
      }

      let criteria: Criterion[] = parsed.criteria.map((c) => ({
        id: newCriterionId(),
        name: String(c.name ?? "").trim().slice(0, 80),
        description: String(c.description ?? "").trim().slice(0, 300),
        weight: Math.max(1, Math.round(Number(c.weight) || 1)),
        mustHave: Boolean(c.mustHave),
        anchors: (c.anchors ?? []).slice(0, 5).map((a) => String(a).slice(0, 160)),
        rationale: c.rationale ? String(c.rationale).slice(0, 200) : undefined,
      }));

      // Pad anchors if model under-delivered
      criteria = criteria.map((c) => {
        const anchors = [...c.anchors];
        while (anchors.length < 5) {
          anchors.push(`${anchors.length} — Insufficient evidence`);
        }
        return { ...c, anchors };
      });

      if (criteria.length < 3 || criteria.length > 6) {
        throw new Error("Model returned invalid criterion count");
      }
      criteria = normalizeWeights(criteria);

      await ctx.runMutation(internal.jobsInternal.saveGeneratedRubric, {
        rubricId: payload.rubricId,
        criteria,
        warnings: parsed.warnings ?? [],
        modelPolicyVersion: `provisional-rubric:${result.model}`,
      });

      return { ok: true as const, rubricId: payload.rubricId };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Generation failed";
      await ctx.runMutation(internal.jobsInternal.markRubricFailed, {
        rubricId: payload.rubricId,
        error: message,
      });
      // Keep fallback criteria already on the draft
      return { ok: false as const, error: message };
    }
  },
});
