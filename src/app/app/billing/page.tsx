"use client";

import { useEffect, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";

type PaddleCheckout = {
  open: (opts: {
    items: Array<{ priceId: string; quantity: number }>;
    customData?: Record<string, string>;
    customer?: { email?: string };
  }) => void;
};

type PaddleGlobal = {
  Environment?: { set: (env: "sandbox" | "production") => void };
  Initialize: (opts: { token: string }) => void;
  Checkout: PaddleCheckout;
};

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

function loadPaddleScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.Paddle) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-paddle="billing"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Paddle script failed")),
      );
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.async = true;
    script.dataset.paddle = "billing";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Paddle script failed"));
    document.body.appendChild(script);
  });
}

export default function BillingPage() {
  const { t } = useI18n();
  const summary = useQuery(api.billing.summary);
  const checkout = useQuery(api.billing.checkoutConfig);
  const account = useQuery(api.accounts.current);
  const linkCustomer = useMutation(api.billing.linkPaddleCustomer);
  const createPortalUrl = useAction(api.billingActions.createPortalUrl);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const clientToken =
    checkout?.clientToken ??
    process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ??
    null;

  const isActive = summary?.subscriptionStatus === "active";
  const isPastDue = summary?.subscriptionStatus === "past_due";

  useEffect(() => {
    if (!clientToken) return;
    let cancelled = false;
    void (async () => {
      try {
        await loadPaddleScript();
        if (cancelled || !window.Paddle) return;
        // Paddle.js v2: environment is set separately, not via Initialize()
        if (checkout?.environment !== "production") {
          window.Paddle.Environment?.set("sandbox");
        }
        window.Paddle.Initialize({ token: clientToken });
        if (!cancelled) setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Paddle init failed");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clientToken, checkout?.environment]);

  async function openCheckout(kind: "subscription" | "topup") {
    setError(null);
    setMessage(null);
    const priceId =
      kind === "subscription"
        ? checkout?.priceIdSubscription
        : checkout?.priceIdTopup;
    if (!priceId || !window.Paddle || !account) {
      setError(t("billing.notConfigured"));
      return;
    }
    if (kind === "topup" && summary?.subscriptionStatus !== "active") {
      setError(t("billing.topupRequires"));
      return;
    }
    try {
      window.Paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        customer: { email: account.user.email },
        customData: { accountId: account.account.id },
      });
      setMessage(t("billing.checkoutOpened"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    }
  }

  async function openPortal() {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const { url } = await createPortalUrl({});
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Portal failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title={t("billing.title")} subtitle={t("billing.subtitle")}>
      <div className="max-w-lg space-y-4">
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {message ? <p className="text-sm text-teal">{message}</p> : null}

        <section className="space-y-3 rounded-lg border border-border bg-surface p-6 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-muted">{t("billing.status")}</span>
            <span className="capitalize font-medium text-ink">
              {summary?.subscriptionStatus ?? "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">{t("billing.remaining")}</span>
            <span className="tabular-nums font-medium text-ink">
              {summary?.analysesRemaining ?? "—"}
            </span>
          </div>
          <div className="flex justify-between text-xs text-ink-secondary">
            <span>
              {t("billing.buckets", {
                trial: summary?.trialAnalysesRemaining ?? 0,
                monthly: summary?.monthlyAnalysesRemaining ?? 0,
                topup: summary?.topupAnalysesRemaining ?? 0,
              })}
            </span>
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-border bg-surface p-6">
          {isActive || isPastDue ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void openPortal()}
              className="w-full rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-hover disabled:opacity-60"
            >
              {t("billing.manage")}
            </button>
          ) : (
            <button
              type="button"
              disabled={!ready && Boolean(clientToken)}
              onClick={() => void openCheckout("subscription")}
              className="w-full rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-hover disabled:opacity-60"
            >
              {t("billing.subscribe")}
            </button>
          )}
          <button
            type="button"
            disabled={summary?.subscriptionStatus !== "active"}
            onClick={() => void openCheckout("topup")}
            className="w-full rounded-md border border-border px-4 py-2.5 text-sm font-medium text-ink disabled:opacity-50"
          >
            {t("billing.topup")}
          </button>
          {!clientToken ? (
            <p className="text-xs text-ink-secondary">
              {t("billing.notConfigured")}{" "}
              <code className="text-[11px]">/paddle/webhook</code>
            </p>
          ) : (
            <p className="text-xs text-ink-secondary">{t("billing.portalHint")}</p>
          )}
          <a href="/pricing" className="block text-sm font-medium text-teal">
            {t("billing.viewPricing")}
          </a>
          <button
            type="button"
            className="text-xs text-ink-muted underline"
            onClick={() => {
              const id = window.prompt("Paste Paddle customer id");
              if (id) void linkCustomer({ paddleCustomerId: id.trim() });
            }}
          >
            {t("billing.linkCustomer")}
          </button>
        </section>
      </div>
    </AppShell>
  );
}
