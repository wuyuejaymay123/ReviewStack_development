import type { Metadata } from "next";
import { EnsureAccount } from "@/components/EnsureAccount";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EnsureAccount>{children}</EnsureAccount>;
}
