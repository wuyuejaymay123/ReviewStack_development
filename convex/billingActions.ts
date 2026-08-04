"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

/**
 * Create a Paddle customer portal session URL for Manage subscription.
 * Requires PADDLE_API_KEY. Falls back with a clear error if unset.
 */
export const createPortalUrl = action({
  args: {},
  handler: async (ctx): Promise<{ url: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const summary = await ctx.runQuery(api.billing.summary, {});
    const customerId = summary.paddleCustomerId;
    if (!customerId) {
      throw new Error("No Paddle customer linked. Subscribe first.");
    }

    const apiKey = process.env.PADDLE_API_KEY;
    if (!apiKey) {
      throw new Error(
        "Paddle portal is not configured (PADDLE_API_KEY). Use Paddle emails to manage billing for now.",
      );
    }

    const env = process.env.PADDLE_ENV === "production" ? "production" : "sandbox";
    const base =
      env === "production"
        ? "https://api.paddle.com"
        : "https://sandbox-api.paddle.com";

    const body: { subscription_ids?: string[] } = {};
    if (summary.paddleSubscriptionId) {
      body.subscription_ids = [summary.paddleSubscriptionId];
    }

    const res = await fetch(
      `${base}/customers/${customerId}/portal-sessions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Paddle portal failed: ${res.status} ${text}`);
    }
    const json = (await res.json()) as {
      data?: {
        urls?: {
          general?: { overview?: string };
          subscriptions?: Array<{
            cancel_subscription?: string;
            update_subscription_payment_method?: string;
          }>;
        };
      };
    };
    const url =
      json.data?.urls?.general?.overview ??
      json.data?.urls?.subscriptions?.[0]?.update_subscription_payment_method;
    if (!url) {
      throw new Error("Paddle portal response missing URL");
    }
    return { url };
  },
});
