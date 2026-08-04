import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifyPaddleSignature } from "./lib/paddleSignature";

const http = httpRouter();

/**
 * Paddle Billing webhook.
 * Configure: https://<deployment>.convex.site/paddle/webhook
 * Requires PADDLE_WEBHOOK_SECRET. Verifies paddle-signature HMAC.
 *
 * Idempotency: event is recorded only AFTER successful handling so a
 * failed handler can be retried (no poison-pill).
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
    const signature = req.headers.get("paddle-signature");
    if (!signature) {
      return new Response("Missing signature", { status: 401 });
    }
    const ok = await verifyPaddleSignature(raw, signature, secret);
    if (!ok) {
      return new Response("Invalid signature", { status: 401 });
    }

    let event: {
      event_id?: string;
      event_type?: string;
      data?: Record<string, unknown>;
    };
    try {
      event = JSON.parse(raw) as typeof event;
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }

    const eventId = String(event.event_id ?? "");
    const type = event.event_type ?? "";
    const data = event.data ?? {};

    if (!eventId) {
      return new Response("Missing event_id", { status: 400 });
    }

    const already = await ctx.runQuery(internal.billing.hasWebhookEvent, {
      eventId,
    });
    if (already) {
      return new Response("ok", { status: 200 });
    }

    try {
      if (
        type === "subscription.activated" ||
        type === "subscription.created"
      ) {
        const status = String(data.status ?? "");
        const id = String(data.id ?? "");
        const customerId = String(data.customer_id ?? "");
        const customData = (data.custom_data ?? {}) as {
          accountId?: string;
        };
        const period = data.current_billing_period as
          | { ends_at?: string }
          | undefined;
        const periodEnd = period?.ends_at
          ? Date.parse(period.ends_at)
          : undefined;
        if (status === "active" || type === "subscription.activated") {
          await ctx.runMutation(internal.billing.applySubscriptionActive, {
            paddleCustomerId: customerId,
            paddleSubscriptionId: id,
            grantMonthly: true,
            currentPeriodEnd:
              periodEnd && !Number.isNaN(periodEnd) ? periodEnd : undefined,
            ...(customData.accountId &&
            typeof customData.accountId === "string" &&
            customData.accountId.length > 0
              ? { accountId: customData.accountId as never }
              : {}),
          });
        }
      } else if (type === "subscription.updated") {
        const status = String(data.status ?? "");
        const id = String(data.id ?? "");
        const customerId = String(data.customer_id ?? "");
        const period = data.current_billing_period as
          | { ends_at?: string }
          | undefined;
        const periodEnd = period?.ends_at
          ? Date.parse(period.ends_at)
          : undefined;
        if (status === "past_due") {
          await ctx.runMutation(internal.billing.applyPastDue, {
            paddleSubscriptionId: id,
          });
        } else if (status === "canceled") {
          await ctx.runMutation(internal.billing.applyCanceled, {
            paddleSubscriptionId: id,
          });
        } else if (status === "active") {
          // Status refresh only — monthly grant comes from transaction.completed
          await ctx.runMutation(internal.billing.applySubscriptionActive, {
            paddleCustomerId: customerId,
            paddleSubscriptionId: id,
            grantMonthly: false,
            currentPeriodEnd:
              periodEnd && !Number.isNaN(periodEnd) ? periodEnd : undefined,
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
        const subscriptionId = data.subscription_id
          ? String(data.subscription_id)
          : "";
        const items = (data.items ?? []) as Array<{
          price?: { id?: string };
          quantity?: number;
        }>;
        const topupPrice = process.env.PADDLE_PRICE_TOPUP;
        const subPrice = process.env.PADDLE_PRICE_SUBSCRIPTION;
        const topupItems = topupPrice
          ? items.filter((i) => i.price?.id === topupPrice)
          : [];
        const subItems = subPrice
          ? items.filter((i) => i.price?.id === subPrice)
          : [];

        if (topupItems.length > 0 && customerId) {
          const qty = topupItems.reduce((s, i) => s + (i.quantity ?? 1), 0);
          await ctx.runMutation(internal.billing.applyTopup, {
            paddleCustomerId: customerId,
            quantityPacks: qty,
            eventId,
          });
        } else if (subscriptionId && customerId) {
          // Renewals only — initial monthly grant is on subscription.activated
          const origin = String(data.origin ?? "");
          if (
            origin === "subscription_recurring" ||
            origin === "subscription_charge"
          ) {
            await ctx.runMutation(internal.billing.applySubscriptionActive, {
              paddleCustomerId: customerId,
              paddleSubscriptionId: subscriptionId,
              grantMonthly: true,
            });
          } else if (
            !origin &&
            subItems.length > 0 &&
            process.env.PADDLE_ENV !== "production"
          ) {
            // Sandbox payloads sometimes omit origin — allow renewal grant there
            await ctx.runMutation(internal.billing.applySubscriptionRenewal, {
              paddleCustomerId: customerId,
              paddleSubscriptionId: subscriptionId,
            });
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "handler error";
      return new Response(message, { status: 500 });
    }

    await ctx.runMutation(internal.billing.recordWebhookEvent, {
      eventId,
      eventType: type,
    });

    return new Response("ok", { status: 200 });
  }),
});

export default http;
