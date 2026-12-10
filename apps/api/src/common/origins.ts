/**
 * Browser origins allowed to call the API (HTTP and the notifications socket).
 *
 * `CORS_ORIGINS` is a comma-separated list, e.g. "https://workspace.rentrik.in,https://loomwork.rentrik.in".
 * When it is empty we fall back to FRONTEND_URL. Never put a list in FRONTEND_URL itself: it is
 * also used to build links in emails (invites, sign-in), logo URLs and the PDF host allowlist,
 * and a single Access-Control-Allow-Origin header can only ever carry one origin, so passing a
 * comma list straight to CORS makes browsers reject every request ("Failed to fetch").
 */
export function corsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS || process.env.FRONTEND_URL || "http://localhost:3000";
  const list = raw
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return list.length ? list : ["http://localhost:3000"];
}

/**
 * The web app's public URL for links in emails and for resolving relative logo paths: the first
 * entry of FRONTEND_URL (tolerates a comma list left over from older configs), no trailing slash.
 */
export function frontendUrl(): string {
  const first = (process.env.FRONTEND_URL || "").split(",")[0].trim().replace(/\/+$/, "");
  return first || "http://localhost:3000";
}
