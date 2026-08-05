import { describe, expect, it } from "vitest";
import { redactResumeText } from "../convex/lib/scoring";

describe("redactResumeText", () => {
  it("keeps employment year ranges like 2020-2024", () => {
    expect(redactResumeText("Acme Corp 2020-2024 Customer Support")).toBe(
      "Acme Corp 2020-2024 Customer Support",
    );
  });

  it("redacts US phone numbers", () => {
    expect(redactResumeText("Call (206) 555-0177 today")).toBe(
      "Call [PHONE] today",
    );
  });

  it("redacts emails", () => {
    expect(redactResumeText("sam.chen.demo@example.com")).toBe("[EMAIL]");
  });
});
