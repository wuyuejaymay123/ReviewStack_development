"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useClerk } from "@clerk/nextjs";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";

const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "UTC",
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Taipei",
];

export default function SettingsPage() {
  const { t } = useI18n();
  const account = useQuery(api.accounts.current);
  const updateTimezone = useMutation(api.accounts.updateTimezone);
  const deleteAccount = useMutation(api.accounts.deleteAccount);
  const { signOut } = useClerk();

  const [timezone, setTimezone] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currentTz = timezone ?? account?.account.timezone ?? "America/New_York";

  async function onSaveTimezone() {
    setError(null);
    try {
      await updateTimezone({ timezone: currentTz });
      setMessage(t("settings.tzSaved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.save"));
    }
  }

  async function onDelete() {
    setError(null);
    setDeleting(true);
    try {
      await deleteAccount({ confirmEmail });
      await signOut({ redirectUrl: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setDeleting(false);
    }
  }

  return (
    <AppShell title={t("settings.title")} subtitle={t("settings.subtitle")}>
      <div className="max-w-lg space-y-6">
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {message ? <p className="text-sm text-teal">{message}</p> : null}

        <section className="space-y-4 rounded-lg border border-border bg-surface p-6 text-sm">
          <div>
            <div className="text-xs font-medium text-ink-muted">
              {t("settings.email")}
            </div>
            <div className="mt-1 text-ink">{account?.user.email ?? "—"}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-ink-muted">
              {t("settings.plan")}
            </div>
            <div className="mt-1 capitalize text-ink">
              {account?.account.subscriptionStatus ?? "—"}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-ink-muted" htmlFor="tz">
              {t("settings.timezone")}
            </label>
            <select
              id="tz"
              className="mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-ink"
              value={currentTz}
              onChange={(e) => setTimezone(e.target.value)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void onSaveTimezone()}
              className="mt-3 rounded-md border border-border px-3 py-2 text-sm font-medium text-ink"
            >
              {t("settings.saveTz")}
            </button>
          </div>
          <p className="text-xs text-ink-secondary">{t("settings.retention")}</p>
        </section>

        <section className="space-y-3 rounded-lg border border-border bg-surface p-6">
          <h2 className="text-sm font-semibold text-ink">
            {t("settings.deleteTitle")}
          </h2>
          <p className="text-xs text-ink-secondary">{t("settings.deleteHint")}</p>
          <input
            type="email"
            placeholder={t("settings.confirmEmail")}
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink"
          />
          <button
            type="button"
            disabled={deleting || !confirmEmail}
            onClick={() => void onDelete()}
            className="rounded-md border border-danger px-3 py-2 text-sm font-medium text-danger disabled:opacity-50"
          >
            {deleting ? t("settings.deleting") : t("settings.deleteBtn")}
          </button>
        </section>
      </div>
    </AppShell>
  );
}
