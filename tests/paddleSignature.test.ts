import { describe, expect, it } from "vitest";
import { verifyPaddleSignature } from "../convex/lib/paddleSignature";

describe("verifyPaddleSignature", () => {
  it("accepts a valid ts+h1 signature", async () => {
    const secret = "test_secret_value";
    const body = '{"event_id":"evt_1","event_type":"subscription.activated"}';
    const ts = String(Math.floor(Date.now() / 1000));
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const sig = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${ts}:${body}`),
    );
    const h1 = [...new Uint8Array(sig)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const header = `ts=${ts};h1=${h1}`;
    await expect(verifyPaddleSignature(body, header, secret)).resolves.toBe(
      true,
    );
  });

  it("rejects tampered body", async () => {
    const secret = "test_secret_value";
    const body = '{"event_id":"evt_1"}';
    const ts = String(Math.floor(Date.now() / 1000));
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const sig = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${ts}:${body}`),
    );
    const h1 = [...new Uint8Array(sig)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    await expect(
      verifyPaddleSignature('{"event_id":"evt_2"}', `ts=${ts};h1=${h1}`, secret),
    ).resolves.toBe(false);
  });
});
