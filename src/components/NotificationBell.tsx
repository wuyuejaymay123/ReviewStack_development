"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function NotificationBell() {
  const { t } = useI18n();
  const data = useQuery(api.notifications.list, { limit: 20 });
  const markRead = useMutation(api.notifications.markRead);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const [open, setOpen] = useState(false);

  const unread = data?.unread ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-ink"
        aria-label={t("nav.alerts")}
      >
        {t("nav.alerts")}
        {unread > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-lg border border-border bg-surface shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <span className="text-xs font-medium text-ink">
              {t("notify.title")}
            </span>
            <button
              type="button"
              className="text-[11px] font-medium text-teal"
              onClick={() => void markAllRead({})}
            >
              {t("notify.markAll")}
            </button>
          </div>
          <ul className="max-h-72 overflow-auto">
            {!data?.items.length ? (
              <li className="px-3 py-6 text-center text-xs text-ink-secondary">
                {t("notify.empty")}
              </li>
            ) : (
              data.items.map(
                (n: {
                  _id: Id<"notifications">;
                  title: string;
                  body: string;
                  read: boolean;
                }) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      className={`w-full border-b border-border px-3 py-2.5 text-left hover:bg-canvas ${
                        n.read ? "opacity-70" : ""
                      }`}
                      onClick={() => {
                        if (!n.read) {
                          void markRead({
                            notificationId: n._id as Id<"notifications">,
                          });
                        }
                      }}
                    >
                      <div className="text-xs font-medium text-ink">
                        {n.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">
                        {n.body}
                      </div>
                    </button>
                  </li>
                ),
              )
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
