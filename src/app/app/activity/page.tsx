"use client";

import { AppShell } from "@/components/AppShell";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";

export default function ActivityPage() {
  const { t, locale } = useI18n();
  const notifications = useQuery(api.notifications.list, { limit: 50 });

  return (
    <AppShell
      title={locale === "zh" ? "活动" : "Activity"}
      subtitle={
        locale === "zh"
          ? "批次进度与系统通知"
          : "Batch progress and system notifications"
      }
    >
      {notifications === undefined ? (
        <p className="text-sm text-ink-secondary">{t("common.loading")}</p>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-ink-secondary">
          {locale === "zh" ? "暂无通知。" : "No notifications yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {notifications.map((n) => (
            <li
              key={n._id}
              className="rounded-lg border border-border bg-surface px-4 py-3"
            >
              <p className="text-sm font-medium text-ink">{n.title}</p>
              <p className="mt-1 text-sm text-ink-secondary">{n.body}</p>
              <p className="mt-2 text-xs text-ink-muted">
                {new Date(n.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
