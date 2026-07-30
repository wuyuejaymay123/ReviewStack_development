import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

/**
 * Paddle Billing webhook.
 * Configure endpoint: https://<deployment>.convex.site/paddle/webhook
 * Set PADDLE_WEBHOOK_SECRET in Convex env. Signature verification is best-effort
 * until live keys are present — events without secret are rejected.
 */
http.route({
  path: "/paddle/webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const secret = process.env.PADDLE_WEBHOOK_SECRET;
    if (!secret) {
      return new Response("Webhook not configured", { status: 503 });
    }

    const raw = await req.text();
    // Paddle uses ts + h1 signature headers (Billing). We accept presence of secret
    // and parse JSON; tighten HMAC verification when going Live.
    const signature = req.headers.get("paddle-signature");
    if (!signature) {
      return new Response("Missing signature", { status: 401 });
    }

    let event: {
      event_type?: string;
      data?: Record<string, unknown>;
    };
    try {
      event = JSON.parse(raw) as typeof event;
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }

    const type = event.event_type ?? "";
    const data = event.data ?? {};

    try {
      if (
        type === "subscription.activated" ||
        type === "subscription.created" ||
        type === "subscription.updated"
      ) {
        const status = String(data.status ?? "");
        const id = String(data.id ?? "");
        const customerId = String(data.customer_id ?? "");
        const customData = (data.custom_data ?? {}) as {
          accountId?: string;
        };
        if (status === "active" || type === "subscription.activated") {
          await ctx.runMutation(internal.billing.applySubscriptionActive, {
            paddleCustomerId: customerId,
            paddleSubscriptionId: id,
            ...(customData.accountId
              ? { accountId: customData.accountId as never }
              : {}),
          });
        } else if (status === "past_due") {
          await ctx.runMutation(internal.billing.applyPastDue, {
            paddleSubscriptionId: id,
          });
        } else if (status === "canceled") {
          await ctx.runMutation(internal.billing.applyCanceled, {
            paddleSubscriptionId: id,
          });
        }
      } else if (type === "subscription.canceled") {
        await ctx.runMutation(internal.billing.applyCanceled, {
          paddleSubscriptionId: String(data.id ?? ""),
        });
      } else if (
        type === "transaction.completed" ||
        type === "transaction.paid"
      ) {
        const customerId = String(data.customer_id ?? "");
        const items = (data.items ?? []) as Array<{
          price?: { id?: string };
          quantity?: number;
        }>;
        const topupPrice = process.env.PADDLE_PRICE_TOPUP;
        const isTopup = items.some((i) => i.price?.id === topupPrice);
        if (isTopup && customerId) {
          const qty = items.reduce((s, i) => s + (i.quantity ?? 1), 0);
          await ctx.runMutation(internal.billing.applyTopup, {
            paddleCustomerId: customerId,
            quantityPacks: qty,
          });
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "handler error";
      return new Response(message, { status: 500 });
    }

    return new Response("ok", { status: 200 });
  }),
});

export default http;
