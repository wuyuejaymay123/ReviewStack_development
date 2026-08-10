import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { IBM_Plex_Sans } from "next/font/google";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  organizationJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/jsonLd";
import { BRAND, SHORT_DESCRIPTION, TAGLINE } from "@/lib/seo/productFacts";
import { getSiteUrl } from "@/lib/seo/site";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${BRAND} — ${TAGLINE}`,
    template: `%s · ${BRAND}`,
  },
  description: SHORT_DESCRIPTION,
  applicationName: BRAND,
  authors: [{ name: BRAND }],
  creator: BRAND,
  publisher: BRAND,
  category: "business software",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: BRAND,
    title: `${BRAND} — ${TAGLINE}`,
    description: SHORT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND} — ${TAGLINE}`,
    description: SHORT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={ibmPlexSans.variable} suppressHydrationWarning>
      <body className={`${ibmPlexSans.className} min-h-screen antialiased`}>
        <ClerkProvider afterSignOutUrl="/">
          <JsonLd
            data={[
              organizationJsonLd(),
              websiteJsonLd(),
              softwareApplicationJsonLd(),
            ]}
          />
          <I18nProvider>
            <ConvexClientProvider>{children}</ConvexClientProvider>
          </I18nProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
