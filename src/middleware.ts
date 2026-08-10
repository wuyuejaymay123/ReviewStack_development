import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/app(.*)"]);

/**
 * vercel.app production domains cannot use Clerk DNS CNAMEs; FAPI must be
 * proxied via /__clerk. Enable when NEXT_PUBLIC_CLERK_PROXY_URL is set (Vercel
 * Production) or the request host is *.vercel.app with a live publishable key
 * (Clerk SDK also auto-proxies in that case).
 */
const shouldProxyFrontendApi = (url: URL) =>
  Boolean(process.env.NEXT_PUBLIC_CLERK_PROXY_URL) ||
  url.hostname.endsWith(".vercel.app");

export default clerkMiddleware(
  async (auth, req) => {
    if (isProtectedRoute(req)) {
      await auth.protect();
    }
  },
  {
    frontendApiProxy: {
      enabled: shouldProxyFrontendApi,
    },
  },
);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
