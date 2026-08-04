/** Strip fences / noise and parse the first JSON object in model output. */
export function parseModelJson<T = unknown>(raw: string): T {
  let text = raw.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model response did not contain a JSON object");
  }
  text = text.slice(start, end + 1);
  try {
    return JSON.parse(text) as T;
  } catch (first) {
    const repaired = repairTruncatedJson(text);
    try {
      return JSON.parse(repaired) as T;
    } catch {
      throw first instanceof Error ? first : new Error(String(first));
    }
  }
}

/** Best-effort close of truncated JSON objects/arrays/strings. */
function repairTruncatedJson(input: string): string {
  let s = input;
  // Close an open string if odd number of unescaped quotes in the tail
  let inString = false;
  let escape = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') inString = !inString;
  }
  if (inString) s += '"';

  const stack: string[] = [];
  inString = false;
  escape = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === "{" || ch === "[") stack.push(ch);
    else if (ch === "}" || ch === "]") stack.pop();
  }
  // Trim trailing comma before closing
  s = s.replace(/,\s*$/, "");
  while (stack.length) {
    const open = stack.pop();
    s += open === "{" ? "}" : "]";
  }
  return s;
}
