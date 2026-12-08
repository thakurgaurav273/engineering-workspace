import type { MetadataRoute } from "next";
import { site } from "@/platform/marketing/site";

/** Marketing pages are crawlable; the signed-in app is not (it renders nothing on the server anyway). */
const APP_PATHS = [
  "/workspace",
  "/checkins",
  "/issues",
  "/goals",
  "/reviews",
  "/recognition",
  "/leaderboard",
  "/people",
  "/teams",
  "/settings",
  "/task-updates",
  "/business",
  "/admin",
  "/apps",
  "/accept-invite",
  "/api/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: APP_PATHS }],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
