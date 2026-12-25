import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "@niano/gridly-themes/styles.css";
import "./globals.css";
import { SiteAnalytics } from "@/components/site-analytics";
import { SiteFooter } from "@/components/site-footer";
import { ScrollToTop } from "@/components/scroll-to-top";
import { SiteHeader } from "@/components/site-header";
import { themeScript } from "@/components/theme-toggle";
import { getGitHubStars } from "@/lib/github";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // "./" is the page being shown, so each page gets its own address. Query strings are left out.
  alternates: { canonical: "./" },
  // Each page's title and description, and app/opengraph-image.png, are added by Next.js.
  openGraph: { type: "website", siteName: "Gridly", url: "./" },
  title: {
    default: "Gridly — Reusable React data grid",
    template: "%s — Gridly",
  },
  description:
    "Gridly is a typed React data grid with editing, validation, selection, clipboard, sorting, filtering, CSV, controlled state, theming and row virtualization.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Fetched on the server and revalidated hourly; `null` when GitHub cannot be reached.
  const githubStars = await getGitHubStars();
  return (
    <html
      lang="en"
      // Lets Next.js turn smooth scrolling off while it moves to the top of a new page.
      data-scroll-behavior="smooth"
      className={cn("font-sans", geist.variable, geistMono.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <ScrollToTop />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader githubStars={githubStars} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter githubStars={githubStars} />
        {/* Vercel Web Analytics (page views, no cookies). Its script is served only by a
            Vercel deployment, which sets VERCEL=1; elsewhere it would 404. */}
        {process.env.VERCEL ? <SiteAnalytics /> : null}
      </body>
    </html>
  );
}
