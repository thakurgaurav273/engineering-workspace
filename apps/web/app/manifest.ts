import type { MetadataRoute } from "next";
import { brand } from "@/shared/lib/brand";
import { site } from "@/platform/marketing/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: brand.name,
    short_name: brand.name,
    description: site.description,
    // `/` shows the signed-in app; signed out, the installed app goes to sign-in instead of the
    // marketing page (home-switch.tsx).
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#0f1017",
    theme_color: "#4338ca",
    categories: ["business", "productivity"],
    icons: [
      { src: "/loomwork-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/loomwork-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Full-bleed versions for Android's adaptive (circle / squircle) icon masks.
      {
        src: "/loomwork-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/loomwork-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Today's check-in",
        url: "/checkins",
        icons: [{ src: "/loomwork-icon-192.png", sizes: "192x192" }],
      },
      {
        name: "New issue by voice",
        short_name: "Voice issue",
        url: "/issues?new=voice",
        icons: [{ src: "/loomwork-icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Issues",
        url: "/issues",
        icons: [{ src: "/loomwork-icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Invoices",
        url: "/business/invoices",
        icons: [{ src: "/loomwork-icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
