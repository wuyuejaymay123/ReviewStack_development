/**
 * Thin OpenAI-compatible client.
 * Set OPENAI_API_KEY (+ optional OPENAI_BASE_URL for DeepSeek / Moonshot / etc.).
 *
 * Structured output:
 * - Default against api.openai.com: json_schema (strict)
 * - Other bases (or AI_RESPONSE_FORMAT=json_object): json_object + schema hint in prompt
 *   (most CN-accessible OpenAI-compatible APIs)
 */

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type StructuredResult = {
  content: string;
  model: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
};

function apiBase() {
  return (
    process.env.OPENAI_BASE_URL?.replace(/\/$/, "") ??
    "https://api.openai.com/v1"
  );
}

function useJsonObjectMode(): boolean {
  const forced = process.env.AI_RESPONSE_FORMAT?.toLowerCase();
  if (forced === "json_object") return true;
  if (forced === "json_schema") return false;
  const base = apiBase();
  return !base.includes("api.openai.com");
}

export async function createJsonCompletion(args: {
  model: string;
  messages: ChatMessage[];
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<StructuredResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not configured on the Convex deployment",
    );
  }

  const jsonObject = useJsonObjectMode();
  const messages = jsonObject
    ? [
        ...args.messages,
        {
          role: "user" as const,
          content: `Return ONLY valid JSON (no markdown) matching this JSON Schema named "${args.schemaName}":\n${JSON.stringify(args.schema)}`,
        },
      ]
    : args.messages;

  const body: Record<string, unknown> = {
    model: args.model,
    messages,
    max_tokens: args.maxTokens ?? 4000,
    response_format: jsonObject
      ? { type: "json_object" }
      : {
          type: "json_schema",
          json_schema: {
            name: args.schemaName,
            strict: true,
            schema: args.schema,
          },
        },
  };

  const response = await fetch(`${apiBase()}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`AI provider error ${response.status}: ${text.slice(0, 500)}`);
  }

  const json = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("AI provider returned empty content");
  }

  return {
    content,
    model: json.model ?? args.model,
    usage: {
      inputTokens: json.usage?.prompt_tokens,
      outputTokens: json.usage?.completion_tokens,
    },
  };
}

export function provisionalRubricModel() {
  return process.env.RUBRIC_MODEL ?? "gpt-4.1-mini";
}

export function provisionalScoringModel() {
  return process.env.SCORING_MODEL ?? "gpt-4.1-mini";
}
