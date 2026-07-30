import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { BRAND, FOOTER_LINKS, SITE_NAV, SUPPORT_EMAIL } from "@/lib/seo/productFacts";

export function MarketingShell({
  children,
  bare = false,
}: {
  children: React.ReactNode;
  bare?: boolean;
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border/60 bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-ink"
          >
            {BRAND}
          </Link>
          {!bare && (
            <nav
              className="hidden items-center gap-5 text-sm font-medium text-ink-secondary md:flex"
              aria-label="Primary"
            >
              {SITE_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-ink"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="flex items-center gap-2">
            <SignedOut>
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <button
                  type="button"
                  className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink"
                >
                  Sign in
                </button>
              </SignInButton>
              <SignInButton mode="modal" forceRedirectUrl="/app">
                <button
                  type="button"
                  className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-hover"
                >
                  Get started
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Link
                href="/app"
                className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-hover"
              >
                Open app
              </Link>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
          </div>
        </div>
      </header>

      {children}

      <footer className="border-t border-border/60">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <p className="text-sm font-semibold text-ink">{BRAND}</p>
          <p className="mt-1 max-w-xl text-sm text-ink-secondary">
            AI-assisted resume review with evidence — humans make the hiring
            call.
          </p>
          <nav
            className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink-muted"
            aria-label="Footer"
          >
            {FOOTER_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-ink">
                {item.label}
              </Link>
            ))}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="hover:text-ink"
            >
              Support
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
