"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";

const AUTH_TIMEOUT_MS = 12_000;

function SetupMissingConvex() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="max-w-md space-y-3 text-sm">
        <h1 className="text-xl font-semibold text-ink">Connect Convex</h1>
        <p className="text-ink-secondary">
          Run <code className="text-ink">npx convex dev</code> and set{" "}
          <code className="text-ink">NEXT_PUBLIC_CONVEX_URL</code> in{" "}
          <code className="text-ink">.env.local</code>, then restart Next.js.
        </p>
      </div>
    </main>
  );
}

/** Ensures Convex User + Account exist after Clerk sign-in. */
export function EnsureAccount({ children }: { children: React.ReactNode }) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  if (!convexUrl) {
    return <SetupMissingConvex />;
  }

  return <EnsureAccountInner>{children}</EnsureAccountInner>;
}

function EnsureAccountInner({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { isLoaded: clerkLoaded, isSignedIn, getToken } = useAuth();
  const { isLoading: convexAuthLoading, isAuthenticated } = useConvexAuth();
  const account = useQuery(
    api.accounts.current,
    isAuthenticated ? {} : "skip",
  );
  const ensure = useMutation(api.accounts.ensure);
  const [bootError, setBootError] = useState<string | null>(null);
  const [ensuring, setEnsuring] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [ensureAttempted, setEnsureAttempted] = useState(false);

  // Don't hang forever on "Signing you in…"
  useEffect(() => {
    if (clerkLoaded && !convexAuthLoading) {
      setTimedOut(false);
      return;
    }
    const id = window.setTimeout(() => setTimedOut(true), AUTH_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [clerkLoaded, convexAuthLoading]);

  useEffect(() => {
    if (!clerkLoaded || convexAuthLoading) return;
    if (!isSignedIn || !isAuthenticated) return;
    if (account === undefined || account !== null || ensuring) return;
    if (bootError || ensureAttempted) return;

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setEnsuring(true);
    setEnsureAttempted(true);
    setBootError(null);
    void (async () => {
      try {
        await getToken({ template: "convex" });
        await ensure({ timezone });
      } catch (err) {
        setBootError(
          err instanceof Error ? err.message : "Account setup failed",
        );
      } finally {
        setEnsuring(false);
      }
    })();
  }, [
    clerkLoaded,
    convexAuthLoading,
    isSignedIn,
    isAuthenticated,
    account,
    ensure,
    ensuring,
    getToken,
    bootError,
    ensureAttempted,
  ]);

  const stillBootingAuth = !clerkLoaded || convexAuthLoading;

  if (stillBootingAuth && !timedOut) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <p className="text-sm text-ink-secondary">{t("ensure.signingIn")}</p>
      </main>
    );
  }

  if (stillBootingAuth && timedOut) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md space-y-3 text-sm text-ink-secondary">
          <p className="font-medium text-ink">{t("ensure.convexAuth")}</p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/sign-in"
              className="rounded-md bg-teal px-3 py-2 font-medium text-white"
            >
              {t("ensure.signInLink")}
            </Link>
            <button
              type="button"
              className="rounded-md border border-border px-3 py-2 font-medium text-ink"
              onClick={() => window.location.reload()}
            >
              {t("common.retry")}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <p className="text-sm text-ink-secondary">
          {t("ensure.pleaseSignIn")}{" "}
          <Link href="/sign-in" className="font-medium text-teal">
            {t("ensure.signInLink")}
          </Link>
        </p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md space-y-3 text-sm text-ink-secondary">
          <p>{t("ensure.convexAuth")}</p>
          <p className="text-xs">
            Check Clerk JWT template <code className="text-ink">convex</code> and
            Convex env <code className="text-ink">CLERK_JWT_ISSUER_DOMAIN</code>.
          </p>
          <Link
            href="/sign-in"
            className="inline-block rounded-md bg-teal px-3 py-2 font-medium text-white"
          >
            {t("ensure.signInLink")}
          </Link>
        </div>
      </main>
    );
  }

  if (bootError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md space-y-3 text-sm">
          <p className="text-danger">{bootError}</p>
          <button
            type="button"
            className="rounded-md border border-border px-3 py-2 font-medium text-ink"
            onClick={() => {
              setBootError(null);
              setEnsuring(false);
              setEnsureAttempted(false);
            }}
          >
            {t("common.retry")}
          </button>
        </div>
      </main>
    );
  }

  if (account === undefined || (account === null && !ensureAttempted)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <p className="text-sm text-ink-secondary">{t("ensure.preparing")}</p>
      </main>
    );
  }

  if (account === null && ensureAttempted && !ensuring) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md space-y-3 text-sm text-ink-secondary">
          <p className="font-medium text-ink">{t("ensure.preparing")}</p>
          <button
            type="button"
            className="rounded-md border border-border px-3 py-2 font-medium text-ink"
            onClick={() => {
              setBootError(null);
              setEnsuring(false);
              setEnsureAttempted(false);
            }}
          >
            {t("common.retry")}
          </button>
        </div>
      </main>
    );
  }

  if (account === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <p className="text-sm text-ink-secondary">{t("ensure.preparing")}</p>
      </main>
    );
  }

  return <>{children}</>;
}
