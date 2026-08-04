import { describe, expect, it } from "vitest";

/**
 * Poison-pill contract: webhook events must be recorded AFTER successful
 * handling so Paddle retries can re-run a failed handler.
 */
type EventStore = Set<string>;

async function handleWebhook(
  store: EventStore,
  eventId: string,
  handler: () => Promise<void>,
): Promise<"ok" | "duplicate" | "retryable_error"> {
  if (store.has(eventId)) return "duplicate";
  try {
    await handler();
  } catch {
    // Do NOT record — allow retry
    return "retryable_error";
  }
  store.add(eventId);
  return "ok";
}

describe("webhook idempotency (post-success record)", () => {
  it("retries after failure then succeeds once", async () => {
    const store: EventStore = new Set();
    let attempts = 0;
    const flaky = async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("transient");
    };

    expect(await handleWebhook(store, "evt_1", flaky)).toBe("retryable_error");
    expect(store.has("evt_1")).toBe(false);

    expect(await handleWebhook(store, "evt_1", flaky)).toBe("ok");
    expect(store.has("evt_1")).toBe(true);

    expect(await handleWebhook(store, "evt_1", flaky)).toBe("duplicate");
    expect(attempts).toBe(2);
  });

  it("old begin-before-handler pattern poisons retries", async () => {
    const store: EventStore = new Set();
    // Bug pattern: record first
    const buggy = async (eventId: string, handler: () => Promise<void>) => {
      if (store.has(eventId)) return "duplicate" as const;
      store.add(eventId);
      try {
        await handler();
        return "ok" as const;
      } catch {
        return "retryable_error" as const;
      }
    };

    await buggy("evt_x", async () => {
      throw new Error("fail");
    });
    // Event already recorded — retry skipped forever
    expect(await buggy("evt_x", async () => undefined)).toBe("duplicate");
  });
});
