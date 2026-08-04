"use client";

import { AppShell } from "@/components/AppShell";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import Link from "next/link";

export default function ActivityPage() {
  const { t } = useI18n();
  const data = useQuery(api.notifications.list, { limit: 50 });
  const markRead = useMutation(api.notifications.markRead);
  const markAllRead = useMutation(api.notifications.markAllRead);

  const items = data?.items;
  const unread = data?.unread ?? 0;

  return (
    <AppShell title={t("activity.title")} subtitle={t("activity.subtitle")}>
      {data === undefined ? (
        <p className="text-sm text-ink-secondary">{t("common.loading")}</p>
      ) : items!.length === 0 ? (
        <p className="text-sm text-ink-secondary">{t("activity.empty")}</p>
      ) : (
        <div className="space-y-4">
          {unread > 0 ? (
            <button
              type="button"
              className="text-sm font-medium text-teal hover:underline"
              onClick={() => void markAllRead({})}
            >
              {t("activity.markAllRead")}
            </button>
          ) : null}
          <ul className="space-y-3">
            {items!.map((n) => (
              <li
                key={n._id}
                className="rounded-lg border border-border bg-surface px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{n.title}</p>
                    <p className="mt-1 text-sm text-ink-secondary">{n.body}</p>
                    <p className="mt-2 text-xs text-ink-muted">
                      {new Date(n.createdAt).toLocaleString()}
                      {!n.read ? " · unread" : ""}
                    </p>
                  </div>
                  {!n.read ? (
                    <button
                      type="button"
                      className="shrink-0 text-xs font-medium text-teal"
                      onClick={() =>
                        void markRead({ notificationId: n._id })
                      }
                    >
                      {t("activity.markRead")}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <Link href="/app" className="inline-block text-sm font-medium text-teal">
            {t("nav.overview")} →
          </Link>
        </div>
      )}
    </AppShell>
  );
}
