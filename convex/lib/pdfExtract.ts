/**
 * Digital PDF text extraction via unpdf (PDF.js serverless).
 * Image-only / scanned PDFs yield short text → caller runs OCR.
 */

import { extractText, getDocumentProxy } from "unpdf";

const MIN_USEFUL_CHARS = 80;

export type PdfTextResult = {
  text: string;
  pageCount: number;
  source: "text_layer" | "empty";
};

/** Ensure a detachable ArrayBuffer copy (avoids DataCloneError in PDF.js worker). */
function toTransferableBytes(bytes: Buffer): Uint8Array {
  const copy = new ArrayBuffer(bytes.byteLength);
  const view = new Uint8Array(copy);
  view.set(bytes);
  return view;
}

/** Last-resort extractor for simple PDFs that only use Tj/TJ operators. */
function extractWithTjHeuristics(bytes: Buffer): string {
  const raw = bytes.toString("latin1");
  const out: string[] = [];
  const tj = /\((?:\\.|[^\\)])*\)\s*Tj/g;
  let m: RegExpExecArray | null;
  while ((m = tj.exec(raw))) {
    const inner = m[0].slice(1, m[0].lastIndexOf(")"));
    const decoded = inner
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "")
      .replace(/\\t/g, "\t")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
    if (decoded.trim()) out.push(decoded);
  }
  return out.join("\n").trim();
}

export async function extractPdfTextLayer(
  bytes: Buffer,
): Promise<PdfTextResult> {
  let pageCount = 1;
  let text = "";

  try {
    const data = toTransferableBytes(bytes);
    const pdf = await getDocumentProxy(data);
    pageCount = pdf.numPages || 1;
    if (pageCount > 20) {
      throw new Error(`PDF exceeds 20 pages`);
    }
    const result = await extractText(pdf, { mergePages: true });
    const rawText = result.text as string | string[];
    text = (
      typeof rawText === "string"
        ? rawText
        : Array.isArray(rawText)
          ? rawText.join("\n")
          : ""
    ).trim();
  } catch (err) {
    // Fall through to heuristics; OCR caller handles empty
    const detail = err instanceof Error ? err.message : String(err);
    if (detail.includes("exceeds 20 pages")) throw err;
    text = extractWithTjHeuristics(bytes);
    pageCount = Math.max(1, Math.ceil(text.length / 3000));
  }

  if (text.length < MIN_USEFUL_CHARS) {
    const heuristic = extractWithTjHeuristics(bytes);
    if (heuristic.length > text.length) text = heuristic;
  }

  return {
    text,
    pageCount,
    source: text.length >= MIN_USEFUL_CHARS ? "text_layer" : "empty",
  };
}

export function isUsefulResumeText(text: string): boolean {
  return text.trim().length >= MIN_USEFUL_CHARS;
}
