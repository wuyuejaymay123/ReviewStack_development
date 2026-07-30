"use client";

import { AppShell } from "@/components/AppShell";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function ActivityPage() {
  const { t } = useI18n();
  return (
    <AppShell title={t("activity.title")} subtitle={t("activity.subtitle")}>
      <div className="rounded-lg border border-border bg-surface px-4 py-8 text-sm text-ink-secondary">
        {t("activity.placeholder")}
      </div>
    </AppShell>
  );
}
