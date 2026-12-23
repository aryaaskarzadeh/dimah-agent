import "./global.css";
import { Body } from "@/app/layout.client";
import { RootProvider } from "fumadocs-ui/provider/next";
import { Geist, Geist_Mono } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { themeColors } from "@/lib/theme";
import { cn } from "cn";
import {
  appName,
  siteDescription,
  siteKeywords,
  siteTitle,
} from "@/lib/shared";
import { siteJsonLd } from "@/lib/structured-data";
import { JsonLd } from "@/components/json-ld";
import { siteAuthor } from "@/lib/author";
import { getSiteUrl, isPublicDocsDeploy } from "@/lib/site-url";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MotionProvider } from "@/components/motion-provider";
import { Analytics } from "@vercel/analytics/next";

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const siteUrl = getSiteUrl();
const indexable = isPublicDocsDeploy();

export const ensureStatic = "navigation";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeColors.light },
    { media: "(prefers-color-scheme: dark)", color: themeColors.dark },
  ],
};

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: siteTitle,
    template: `%s | ${appName}`,
  },
  description: siteDescription,
  applicationName: appName,
  category: "technology",
  keywords: [...siteKeywords],
  authors: [{ name: siteAuthor.name, url: siteAuthor.url }],
  creator: "@dimahkzx",
  publisher: appName,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl.origin,
    siteName: appName,
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    site: "@dimahkzx",
    creator: "@dimahkzx",
    title: siteTitle,
    description: siteDescription,
  },
  robots: indexable
    ? { index: true, follow: true }
    : { index: false, follow: false },
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        fontSans.className,
        "font-sans",
        fontSans.variable,
        fontMono.variable,
      )}
      suppressHydrationWarning
    >
      <head>
        <JsonLd data={siteJsonLd(siteUrl.origin)} />
      </head>
      <Body>
        <RootProvider theme={{ enabled: true }}>
          <MotionProvider>
            <TooltipProvider>{children}</TooltipProvider>
          </MotionProvider>
        </RootProvider>
        <Analytics />
      </Body>
    </html>
  );
}
