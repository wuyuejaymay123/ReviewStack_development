import { describe, expect, it } from "vitest";

/**
 * Feedback loop for Activity page contract:
 * notifications.list returns { items, unread }, not a bare array.
 * (Mirrors convex/notifications.ts — Activity must not call .map on the root.)
 */
type NotificationsListResult = {
  items: Array<{ _id: string; title: string; body: string; createdAt: number }>;
  unread: number;
};

function activityCanRender(
  notifications: NotificationsListResult | undefined,
): "loading" | "empty" | "list" | "crash" {
  if (notifications === undefined) return "loading";
  // Bug pattern: treat API root as array
  const asArray = notifications as unknown as unknown[];
  if (typeof (asArray as { length?: number }).length === "number" && !("items" in notifications)) {
    return "list";
  }
  if (!("items" in notifications) || !Array.isArray(notifications.items)) {
    return "crash";
  }
  return notifications.items.length === 0 ? "empty" : "list";
}

describe("Activity page notifications contract", () => {
  it("renders list when API returns { items, unread } with data", () => {
    const apiShape: NotificationsListResult = {
      items: [
        {
          _id: "n1",
          title: "Batch completed",
          body: "3 files processed",
          createdAt: 1,
        },
      ],
      unread: 1,
    };
    expect(activityCanRender(apiShape)).toBe("list");
  });

  it("must use .items (root is not an array)", () => {
    const apiShape: NotificationsListResult = {
      items: [
        {
          _id: "n1",
          title: "Batch completed",
          body: "3 files processed",
          createdAt: 1,
        },
      ],
      unread: 1,
    };
    expect(Array.isArray(apiShape)).toBe(false);
    expect(Array.isArray(apiShape.items)).toBe(true);
    expect(activityCanRender(apiShape)).toBe("list");
    expect(activityCanRender({ items: [], unread: 0 })).toBe("empty");
  });
});
