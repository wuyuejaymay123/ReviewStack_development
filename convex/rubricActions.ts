"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import {
  createJsonCompletion,
  provisionalRubricModel,
} from "./lib/aiProvider";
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

    await ctx.runMutation(internal.jobsInternal.markRubricGenerating, {
      rubricId: payload.rubricId,
    });

    try {
      const result = await createJsonCompletion({
        model: provisionalRubricModel(),
        schemaName: "scoring_rubric",
        schema: rubricSchema as unknown as Record<string, unknown>,
        messages: [
          {
            role: "system",
            content: `You create hiring scoring rubrics for US SMB roles.
Rules:
- Output 3–6 job-relevant criteria only.
- Weights must be positive numbers that will be normalized to 100.
- Each criterion needs exactly 5 behavioral anchors labeled 0 through 4.
- Never include protected characteristics (race, sex, age, religion, disability, national origin, pregnancy, etc.) or prestige proxies (elite schools, famous employers as merit).
- If the JD asks for protected or unlawful filters, exclude them and list a short warning.
- mustHave=true only for clearly stated hard requirements that can be evidenced in a resume.
- English only. Be concrete and evidence-oriented.`,
          },
          {
            role: "user",
            content: `Job title: ${payload.title}\n\nJob description:\n${payload.jdText}`,
          },
        ],
      });

      const parsed = JSON.parse(result.content) as {
        warnings: string[];
        criteria: Array<{
          name: string;
          description: string;
          weight: number;
          mustHave: boolean;
          anchors: string[];
          rationale: string;
        }>;
      };

      let criteria: Criterion[] = parsed.criteria.map((c) => ({
        id: newCriterionId(),
        name: c.name.trim(),
        description: c.description.trim(),
        weight: Math.max(1, Math.round(c.weight)),
        mustHave: c.mustHave,
        anchors: c.anchors.slice(0, 5),
        rationale: c.rationale,
      }));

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
