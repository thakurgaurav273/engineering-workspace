import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/platform/providers/providers";
import { brand } from "@/shared/lib/brand";
import { themeInitScript } from "@/shared/lib/theme-script";
import { site } from "@/platform/marketing/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${brand.name}: check-ins, goals, issues and invoicing in one workspace`,
    template: `%s | ${brand.name}`,
  },
  description: site.description,
  applicationName: brand.name,
  authors: [{ name: site.company, url: site.url }],
  creator: site.company,
  publisher: site.company,
  keywords: [
    "daily check-ins",
    "async standup",
    "OKR and goal tracking",
    "issue tracker",
    "weekly performance reviews",
    "employee recognition",
    "GST invoicing",
    "quotations and proposals",
    "offer letters",
  ],
  openGraph: { type: "website", siteName: brand.name, locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, email: false, address: false },
  // Added to the home screen, the app opens full-screen like a native app (iOS reads these;
  // Android and desktop read app/manifest.ts).
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: "default" },
  icons: {
    icon: brand.logoUrl,
    // iOS needs a PNG; the bundled one is used unless a deployment brings its own raster logo.
    apple: brand.logoUrl.endsWith(".svg") ? "/apple-touch-icon.png" : brand.logoUrl,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // On Android the on-screen keyboard shrinks the page instead of covering form fields.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1017" },
  ],
};

// Marks signed-in visitors before first paint, so the public landing page at `/` can stay
// hidden while their app loads in its place (see platform/marketing/home-switch.tsx).
const authFlagScript = `(function(){try{if(localStorage.getItem("grovyn_access_token"))document.documentElement.dataset.authed="1"}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the inline scripts set `dark` and `data-authed` on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: authFlagScript }} />
        <style>{"html[data-authed] [data-landing]{visibility:hidden}"}</style>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
