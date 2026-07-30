"use client";

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function MaintenanceBanner() {
  const { t } = useI18n();
  const platform = useQuery(api.platform.status);
  const account = useQuery(api.accounts.current);

  if (platform && !platform.writesEnabled) {
    return (
      <div className="border-b border-border bg-teal-soft px-10 py-2.5 text-sm text-teal">
        {t("banner.maintenance")} Support: wuyuejaymay@gmail.com
      </div>
    );
  }

  const status = account?.account.subscriptionStatus;
  if (status === "canceled" || status === "expired") {
    return (
      <div className="border-b border-border bg-subtle px-10 py-2.5 text-sm text-ink-secondary">
        {t("banner.readonly")}{" "}
        <a href="/app/billing" className="font-medium text-teal">
          {t("banner.resubscribe")}
        </a>{" "}
        {t("banner.toAnalyze")}
      </div>
    );
  }

  if (status === "past_due" && account?.account.gracePeriodEndsAt) {
    const daysLeft = Math.max(
      0,
      Math.ceil(
        (account.account.gracePeriodEndsAt - Date.now()) / (24 * 60 * 60 * 1000),
      ),
    );
    return (
      <div className="border-b border-border bg-subtle px-10 py-2.5 text-sm text-ink-secondary">
        {t("banner.pastDue", { n: daysLeft })}
      </div>
    );
  }

  return null;
}
