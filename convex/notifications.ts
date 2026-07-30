import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireIdentity } from "./lib/auth";

const NOTIFICATION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const limit = args.limit ?? 30;
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_account_and_created", (q) =>
        q.eq("accountId", account._id),
      )
      .order("desc")
      .take(limit);
    const unread = rows.filter((n) => !n.read).length;
    return { items: rows, unread };
  },
});

export const markRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    const row = await ctx.db.get(args.notificationId);
    if (!row || row.accountId !== account._id) {
      throw new Error("Notification not found");
    }
    await ctx.db.patch(row._id, { read: true });
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const { account } = await requireIdentity(ctx);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .collect();
    for (const row of rows) {
      if (!row.read) await ctx.db.patch(row._id, { read: true });
    }
  },
});

export async function pushNotification(
  ctx: {
    db: {
      insert: (
        table: "notifications",
        doc: {
          accountId: import("./_generated/dataModel").Id<"accounts">;
          title: string;
          body: string;
          read: boolean;
          createdAt: number;
          expiresAt: number;
        },
      ) => Promise<unknown>;
    };
  },
  accountId: import("./_generated/dataModel").Id<"accounts">,
  title: string,
  body: string,
) {
  const now = Date.now();
  await ctx.db.insert("notifications", {
    accountId,
    title,
    body,
    read: false,
    createdAt: now,
    expiresAt: now + NOTIFICATION_TTL_MS,
  });
}
