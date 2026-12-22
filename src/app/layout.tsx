import type { Metadata, Viewport } from "next";
import { BRAND, PACKAGE_NAME } from "@/lib/brand";
import { appUrl, siteIndexable } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: BRAND,
    template: `%s · ${BRAND}`,
  },
  description: `The ${PACKAGE_NAME} in Kochi, with the rest of the week in Kerala.`,
  robots: siteIndexable() ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf8f5",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The homepage marks <html> before paint (lite mode, data-js); those attributes are expected to differ.
    <html lang="en-GB" suppressHydrationWarning>
      <body className="min-h-screen bg-sand-50 text-ink-800 antialiased">
        {children}
      </body>
    </html>
  );
}
