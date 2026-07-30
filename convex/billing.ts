import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireIdentity, remainingAnalyses } from "./lib/auth";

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

/**
 * Returns Checkout hints. Live Paddle.js overlay is wired on the client
 * when NEXT_PUBLIC_PADDLE_CLIENT_TOKEN is set.
 */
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
    };
  },
});

export const applySubscriptionActive = internalMutation({
  args: {
    paddleCustomerId: v.string(),
    paddleSubscriptionId: v.string(),
    currentPeriodEnd: v.optional(v.number()),
    accountId: v.optional(v.id("accounts")),
  },
  handler: async (ctx, args) => {
    let account = args.accountId
      ? await ctx.db.get(args.accountId)
      : null;
    if (!account) {
      const all = await ctx.db.query("accounts").collect();
      account =
        all.find((a) => a.paddleCustomerId === args.paddleCustomerId) ?? null;
    }
    if (!account) {
      throw new Error("Account not found for Paddle customer");
    }

    await ctx.db.patch(account._id, {
      subscriptionStatus: "active",
      paddleCustomerId: args.paddleCustomerId,
      paddleSubscriptionId: args.paddleSubscriptionId,
      currentPeriodEnd: args.currentPeriodEnd,
      gracePeriodEndsAt: undefined,
      monthlyAnalysesRemaining: MONTHLY_GRANT,
      trialAnalysesRemaining: 0,
    });
    await ctx.db.insert("quotaLedger", {
      accountId: account._id,
      kind: "grant_monthly",
      amount: MONTHLY_GRANT,
      source: "monthly",
      note: "Subscription activated / renewed",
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
    const grace = Date.now() + 3 * 24 * 60 * 60 * 1000;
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

export const applyTopup = internalMutation({
  args: {
    paddleCustomerId: v.string(),
    quantityPacks: v.optional(v.number()),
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
      note: `Paddle top-up x${packs}`,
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
    await ctx.db.patch(account._id, {
      paddleCustomerId: args.paddleCustomerId,
    });
  },
});
