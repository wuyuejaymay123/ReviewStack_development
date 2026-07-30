"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { ReactNode } from "react";
import { MaintenanceBanner } from "@/components/MaintenanceBanner";
import { NotificationBell } from "@/components/NotificationBell";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Locale } from "@/lib/i18n/messages";

function NavLink({
  href,
  label,
  exact,
}: {
  href: string;
  label: string;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname.startsWith(href);
  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[13px] font-medium ${
        active
          ? "bg-teal-soft text-teal"
          : "text-ink-secondary hover:bg-subtle hover:text-ink"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-teal" : "bg-ink-muted"
        }`}
      />
      {label}
    </Link>
  );
}

function LanguageSwitch() {
  const { locale, setLocale, labels, t } = useI18n();
  return (
    <label className="flex items-center gap-2 px-2 text-xs text-ink-muted">
      <span className="sr-only">{t("lang.label")}</span>
      <select
        aria-label={t("lang.label")}
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className="w-full rounded-md border border-border bg-canvas px-2 py-1.5 text-xs font-medium text-ink"
      >
        {(Object.keys(labels) as Locale[]).map((code) => (
          <option key={code} value={code}>
            {labels[code]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const { t } = useI18n();
  const nav = [
    { href: "/app", label: t("nav.overview"), exact: true },
    { href: "/app/jobs", label: t("nav.jobs") },
    { href: "/app/activity", label: t("nav.activity") },
  ];
  const bottomNav = [
    { href: "/app/billing", label: t("nav.billing") },
    { href: "/app/settings", label: t("nav.settings") },
  ];

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-border bg-surface px-4 py-6">
        <div className="space-y-5">
          <Link href="/app" className="px-2 text-lg font-semibold text-ink">
            ReviewStack
          </Link>
          <nav className="space-y-1">
            {nav.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </nav>
        </div>
        <div className="space-y-3">
          <nav className="space-y-1">
            {bottomNav.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </nav>
          <LanguageSwitch />
          <div className="flex items-center gap-2 px-2 pt-2">
            <UserButton afterSignOutUrl="/" />
            <span className="text-xs text-ink-muted">{t("nav.account")}</span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <MaintenanceBanner />
        <header className="flex items-start justify-between gap-4 border-b border-border bg-surface px-10 py-5">
          <div>
            <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-ink">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <NotificationBell />
            {actions}
          </div>
        </header>
        <main className="flex-1 px-10 py-7">{children}</main>
      </div>
    </div>
  );
}
