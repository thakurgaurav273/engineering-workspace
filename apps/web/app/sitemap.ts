import type { MetadataRoute } from "next";
import { MARKETING_PATHS, site } from "@/platform/marketing/site";

const PRIORITY: Record<string, number> = {
  "/": 1,
  "/product/engineering": 0.9,
  "/product/business": 0.9,
  "/pricing": 0.9,
  "/security": 0.6,
  "/about": 0.5,
  "/contact": 0.5,
  "/privacy": 0.3,
  "/terms": 0.3,
};

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [...MARKETING_PATHS, "/login"].map((path) => ({
    url: `${site.url}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: path === "/privacy" || path === "/terms" ? "yearly" : "monthly",
    priority: PRIORITY[path] ?? 0.4,
  }));
}
