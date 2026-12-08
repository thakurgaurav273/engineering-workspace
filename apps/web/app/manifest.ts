import type { MetadataRoute } from "next";
import { brand } from "@/shared/lib/brand";
import { site } from "@/platform/marketing/site";

export default function manifest(): MetadataRoute.Manifest {

  return {
    name: brand.name,
    short_name: brand.name,
    description: site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#4338ca",
    icons: [
      { src: "/loomwork-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/loomwork-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/loomwork-mark.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
