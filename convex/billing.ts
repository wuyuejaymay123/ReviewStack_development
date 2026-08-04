import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { requireIdentity, remainingAnalyses } from "./lib/auth";
import type { Id } from "./_generated/dataModel";

const MONTHLY_GRANT = 500;
const TOPUP_GRANT = 100;

export const summary = query({
  args: {},
  handler: async (ctx) => {
    const { account } = await requireIdentity(ctx);
    return {
      subscriptionStatus: account.subscriptionStatus,
      analysesRemaining: remainingAnalyses(account),
      trialAnalysesRemaining: account.trialAnalysesRemaining,
      monthlyAnalysesRemaining: account.monthlyAnalysesRemaining,
      topupAnalysesRemaining: account.topupAnalysesRemaining,
      currentPeriodEnd: account.currentPeriodEnd,
      gracePeriodEndsAt: account.gracePeriodEndsAt,
      paddleCustomerId: account.paddleCustomerId,
      paddleSubscriptionId: account.paddleSubscriptionId,
      hasPaddle: Boolean(process.env.PADDLE_CLIENT_TOKEN),
      prices: {
        subscriptionUsd: 59,
        topupUsd: 19,
        monthlyAnalyses: MONTHLY_GRANT,
        topupAnalyses: TOPUP_GRANT,
      },
    };
  },
});

export const checkoutConfig = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    return {
      clientToken: process.env.PADDLE_CLIENT_TOKEN ?? null,
      priceIdSubscription: process.env.PADDLE_PRICE_SUBSCRIPTION ?? null,
      priceIdTopup: process.env.PADDLE_PRICE_TOPUP ?? null,
      environment:
        process.env.PADDLE_ENV === "production" ? "production" : "sandbox",
      portalConfigured: Boolean(process.env.PADDLE_API_KEY),
    };
  },
});

export const hasWebhookEvent = internalQuery({
  args: { eventId: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("paddleEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    return existing !== null;
  },
});

/** Record only after handler success — enables webhook retries on failure. */
export const recordWebhookEvent = internalMutation({
  args: {
    eventId: v.string(),
    eventType: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("paddleEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (existing) return;
    await ctx.db.insert("paddleEvents", {
      eventId: args.eventId,
      eventType: args.eventType,
      processedAt: Date.now(),
    });
  },
});

/** @deprecated Prefer hasWebhookEvent + recordWebhookEvent */
export const beginWebhookEvent = internalMutation({
  args: {
    eventId: v.string(),
    eventType: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("paddleEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (existing) return false;
    await ctx.db.insert("paddleEvents", {
      eventId: args.eventId,
      eventType: args.eventType,
      processedAt: Date.now(),
    });
    return true;
  },
});

function resolveAccountId(
  accountId: Id<"accounts"> | undefined,
): Id<"accounts"> | null {
  return accountId ?? null;
}

export const applySubscriptionActive = internalMutation({
  args: {
    paddleCustomerId: v.string(),
    paddleSubscriptionId: v.string(),
    currentPeriodEnd: v.optional(v.number()),
    accountId: v.optional(v.id("accounts")),
    /** Only true for activated/created/renewal charges — not every subscription.updated */
    grantMonthly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let account = null;
    const requestedId = resolveAccountId(args.accountId);

    if (requestedId) {
      const byCustom = await ctx.db.get(requestedId);
      if (byCustom) {
        // Reject hijack: custom_data.accountId must not steal another customer's link
        if (
          byCustom.paddleCustomerId &&
          args.paddleCustomerId &&
          byCustom.paddleCustomerId !== args.paddleCustomerId
        ) {
          throw new Error(
            "custom_data.accountId does not match linked Paddle customer",
          );
        }
        // If customer already linked to a different account, ignore custom_data
        if (args.paddleCustomerId) {
          const all = await ctx.db.query("accounts").collect();
          const byCustomer = all.find(
            (a) => a.paddleCustomerId === args.paddleCustomerId,
          );
          if (byCustomer && byCustomer._id !== byCustom._id) {
            throw new Error(
              "Paddle customer already linked to a different account",
            );
          }
        }
        account = byCustom;
      }
    }

    if (!account && args.paddleCustomerId) {
      const all = await ctx.db.query("accounts").collect();
      account =
        all.find((a) => a.paddleCustomerId === args.paddleCustomerId) ?? null;
    }
    if (!account) {
      throw new Error("Account not found for Paddle customer");
    }

    const grantMonthly = args.grantMonthly === true;
    const patch: Record<string, unknown> = {
      subscriptionStatus: "active",
      paddleCustomerId: args.paddleCustomerId || account.paddleCustomerId,
      paddleSubscriptionId: args.paddleSubscriptionId,
      gracePeriodEndsAt: undefined,
      trialAnalysesRemaining: 0,
    };
    if (args.currentPeriodEnd !== undefined) {
      patch.currentPeriodEnd = args.currentPeriodEnd;
    }
    if (grantMonthly) {
      patch.monthlyAnalysesRemaining = MONTHLY_GRANT;
    }
    await ctx.db.patch(account._id, patch);

    if (grantMonthly) {
      await ctx.db.insert("quotaLedger", {
        accountId: account._id,
        kind: "grant_monthly",
        amount: MONTHLY_GRANT,
        source: "monthly",
        note: "Subscription activated / renewed",
        createdAt: Date.now(),
      });
    }
  },
});

/**
 * Renewal grant that only fires when the account is already subscribed.
 * Avoids double-granting on the first checkout transaction in sandbox.
 */
export const applySubscriptionRenewal = internalMutation({
  args: {
    paddleCustomerId: v.string(),
    paddleSubscriptionId: v.string(),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("accounts").collect();
    const account = all.find(
      (a) => a.paddleCustomerId === args.paddleCustomerId,
    );
    if (!account) throw new Error("Account not found for Paddle customer");
    if (
      account.subscriptionStatus !== "active" &&
      account.subscriptionStatus !== "past_due"
    ) {
      // First purchase — wait for subscription.activated
      return;
    }
    await ctx.db.patch(account._id, {
      subscriptionStatus: "active",
      paddleSubscriptionId: args.paddleSubscriptionId,
      monthlyAnalysesRemaining: MONTHLY_GRANT,
      gracePeriodEndsAt: undefined,
      trialAnalysesRemaining: 0,
    });
    await ctx.db.insert("quotaLedger", {
      accountId: account._id,
      kind: "grant_monthly",
      amount: MONTHLY_GRANT,
      source: "monthly",
      note: "Subscription renewed",
      createdAt: Date.now(),
    });
  },
});

export const applyPastDue = internalMutation({
  args: {
    paddleSubscriptionId: v.string(),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("accounts").collect();
    const account = all.find(
      (a) => a.paddleSubscriptionId === args.paddleSubscriptionId,
    );
    if (!account) return;
    const now = Date.now();
    // Do not extend an existing future grace window on replay
    if (
      account.subscriptionStatus === "past_due" &&
      account.gracePeriodEndsAt !== undefined &&
      account.gracePeriodEndsAt > now
    ) {
      return;
    }
    const grace = now + 3 * 24 * 60 * 60 * 1000;
    await ctx.db.patch(account._id, {
      subscriptionStatus: "past_due",
      gracePeriodEndsAt: grace,
    });
  },
});

export const applyCanceled = internalMutation({
  args: {
    paddleSubscriptionId: v.string(),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("accounts").collect();
    const account = all.find(
      (a) => a.paddleSubscriptionId === args.paddleSubscriptionId,
    );
    if (!account) return;
    await ctx.db.patch(account._id, {
      subscriptionStatus: "canceled",
      gracePeriodEndsAt: undefined,
    });
  },
});

/** Mark past_due after grace, and canceled after period end, as expired. */
export const sweepExpiredSubscriptions = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const all = await ctx.db.query("accounts").collect();
    for (const account of all) {
      if (
        account.subscriptionStatus === "past_due" &&
        account.gracePeriodEndsAt !== undefined &&
        account.gracePeriodEndsAt <= now
      ) {
        await ctx.db.patch(account._id, {
          subscriptionStatus: "expired",
          gracePeriodEndsAt: undefined,
        });
      } else if (
        account.subscriptionStatus === "canceled" &&
        account.currentPeriodEnd !== undefined &&
        account.currentPeriodEnd <= now
      ) {
        await ctx.db.patch(account._id, {
          subscriptionStatus: "expired",
        });
      }
    }
  },
});

export const applyTopup = internalMutation({
  args: {
    paddleCustomerId: v.string(),
    quantityPacks: v.optional(v.number()),
    eventId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("accounts").collect();
    const account = all.find(
      (a) => a.paddleCustomerId === args.paddleCustomerId,
    );
    if (!account) throw new Error("Account not found for top-up");
    if (account.subscriptionStatus !== "active") {
      throw new Error("Top-ups require an active subscription");
    }
    const packs = args.quantityPacks ?? 1;
    const grant = packs * TOPUP_GRANT;
    await ctx.db.patch(account._id, {
      topupAnalysesRemaining: account.topupAnalysesRemaining + grant,
    });
    await ctx.db.insert("quotaLedger", {
      accountId: account._id,
      kind: "grant_topup",
      amount: grant,
      source: "topup",
      note: args.eventId
        ? `Paddle top-up x${packs} event=${args.eventId}`
        : `Paddle top-up x${packs}`,
      createdAt: Date.now(),
    });
  },
});

export const linkPaddleCustomer = mutation({
  args: {
    paddleCustomerId: v.string(),
  },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    if (
      account.paddleCustomerId &&
      account.paddleCustomerId !== args.paddleCustomerId
    ) {
      throw new Error("Paddle customer already linked to this account");
    }
    // Reject if another Account already owns this customer id
    const all = await ctx.db.query("accounts").collect();
    const taken = all.find(
      (a) =>
        a._id !== account._id &&
        a.paddleCustomerId === args.paddleCustomerId,
    );
    if (taken) {
      throw new Error("Paddle customer already linked elsewhere");
    }
    await ctx.db.patch(account._id, {
      paddleCustomerId: args.paddleCustomerId,
    });
  },
});
