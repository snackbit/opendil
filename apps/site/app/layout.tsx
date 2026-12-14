import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteProvider } from "@/components/site/provider";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SkipLink } from "@/components/site/skip-link";
import "./global.css";

export const metadata: Metadata = {
  title: { default: "OpenDIL", template: "%s · OpenDIL" },
  description: "Streaming interactive documents for React.",
};

/*
 * Browser toolbar tint before hydration: the canvas colour (--od-canvas in tokens.css) of the
 * theme the OS prefers. ThemeControl retints both tags from the painted canvas once a visitor's
 * stored choice is applied (syncThemeColor in components/site/motion/theme-transition.ts).
 */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafb" },
    { media: "(prefers-color-scheme: dark)", color: "#07080b" },
  ],
};

/** The only root layout: every route shares it and its header, so navigation stays client-side. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <SiteProvider>
          <SkipLink />
          <SiteHeader />
          <div id="od-content" className="flex flex-1 flex-col" tabIndex={-1}>
            {children}
          </div>
          <SiteFooter />
        </SiteProvider>
        {/* Vercel serves the analytics script only on its deployments; other builds would 404 it. */}
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
