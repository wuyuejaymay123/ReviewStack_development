/**
 * OCR for image / scanned PDFs.
 *
 * Providers (set OCR_PROVIDER):
 * - azure  → Azure AI Document Intelligence (prebuilt-read). Recommended.
 * - none   → OCR disabled (default)
 *
 * Env:
 *   OCR_PROVIDER=azure
 *   AZURE_DOC_INTEL_ENDPOINT=https://YOUR.cognitiveservices.azure.com
 *   AZURE_DOC_INTEL_KEY=...
 */

const MAX_PAGES = 20;

export type OcrResult = {
  text: string;
  pageCount: number;
  provider: string;
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function ocrWithAzure(bytes: Buffer): Promise<OcrResult> {
  const endpoint = (process.env.AZURE_DOC_INTEL_ENDPOINT ?? "").replace(
    /\/$/,
    "",
  );
  const key = process.env.AZURE_DOC_INTEL_KEY ?? "";
  if (!endpoint || !key) {
    throw new Error(
      "OCR is not configured. Set AZURE_DOC_INTEL_ENDPOINT and AZURE_DOC_INTEL_KEY on Convex.",
    );
  }

  const analyzeUrl = `${endpoint}/documentintelligence/documentModels/prebuilt-read:analyze?api-version=2024-11-30`;
  const start = await fetch(analyzeUrl, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/pdf",
    },
    body: new Uint8Array(bytes),
  });

  if (start.status !== 202) {
    const body = await start.text();
    throw new Error(
      `Azure OCR start failed (${start.status}): ${body.slice(0, 300)}`,
    );
  }

  const opLocation = start.headers.get("operation-location");
  if (!opLocation) {
    throw new Error("Azure OCR missing operation-location header");
  }

  // Poll up to ~90s
  for (let i = 0; i < 45; i++) {
    await sleep(2000);
    const poll = await fetch(opLocation, {
      headers: { "Ocp-Apim-Subscription-Key": key },
    });
    const json = (await poll.json()) as {
      status?: string;
      error?: { message?: string };
      analyzeResult?: {
        content?: string;
        pages?: unknown[];
      };
    };
    if (json.status === "failed") {
      throw new Error(
        `Azure OCR failed: ${json.error?.message ?? "unknown error"}`,
      );
    }
    if (json.status === "succeeded") {
      const text = (json.analyzeResult?.content ?? "").trim();
      const pageCount = json.analyzeResult?.pages?.length ?? 1;
      if (pageCount > MAX_PAGES) {
        throw new Error(`PDF exceeds ${MAX_PAGES} pages`);
      }
      if (!text) {
        throw new Error("Azure OCR returned empty text");
      }
      return { text, pageCount, provider: "azure" };
    }
  }
  throw new Error("Azure OCR timed out");
}

export async function ocrPdf(bytes: Buffer): Promise<OcrResult> {
  const provider = (process.env.OCR_PROVIDER ?? "none").toLowerCase();
  if (provider === "azure") {
    return await ocrWithAzure(bytes);
  }
  if (provider === "none" || provider === "") {
    throw new Error(
      "This PDF has little or no selectable text (likely a scan/image). Configure OCR_PROVIDER=azure plus Azure Document Intelligence keys on Convex to enable image PDF recognition.",
    );
  }
  throw new Error(`Unsupported OCR_PROVIDER: ${provider}`);
}

export function ocrConfigured(): boolean {
  const provider = (process.env.OCR_PROVIDER ?? "none").toLowerCase();
  if (provider === "azure") {
    return Boolean(
      process.env.AZURE_DOC_INTEL_ENDPOINT && process.env.AZURE_DOC_INTEL_KEY,
    );
  }
  return false;
}
