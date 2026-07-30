import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { writesEnabled } from "./lib/platform";
import { requireIdentity } from "./lib/auth";

const PLATFORM_KEY = "default";

export const status = query({
  args: {},
  handler: async (ctx) => {
    const enabled = await writesEnabled(ctx);
    return { writesEnabled: enabled };
  },
});

/** Founder-only: set CONVEX_PLATFORM_ADMIN_SECRET and pass the same secret. */
export const setWritesEnabled = mutation({
  args: {
    enabled: v.boolean(),
    adminSecret: v.string(),
  },
  handler: async (ctx, args) => {
    const expected = process.env.PLATFORM_ADMIN_SECRET;
    if (!expected || args.adminSecret !== expected) {
      throw new Error("Forbidden");
    }
    const existing = await ctx.db
      .query("platformSettings")
      .withIndex("by_key", (q) => q.eq("key", PLATFORM_KEY))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        writesEnabled: args.enabled,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("platformSettings", {
        key: PLATFORM_KEY,
        writesEnabled: args.enabled,
        updatedAt: now,
      });
    }
    return { writesEnabled: args.enabled };
  },
});

export const ensureDefaults = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("platformSettings")
      .withIndex("by_key", (q) => q.eq("key", PLATFORM_KEY))
      .unique();
    if (!existing) {
      await ctx.db.insert("platformSettings", {
        key: PLATFORM_KEY,
        writesEnabled: true,
        updatedAt: Date.now(),
      });
    }
  },
});

export const requireAuthProbe = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx).catch(() => null);
    return { signedIn: identity !== null };
  },
});
