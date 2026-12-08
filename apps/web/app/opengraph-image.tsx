import { ImageResponse } from "next/og";
import { brand } from "@/shared/lib/brand";

/** Default social preview for every page: the brand on the same deep indigo as the site's hero. */
export const alt = `${brand.name}: check-ins, goals, issues and invoicing in one workspace`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CHIPS: [string, string][] = [
  ["Check-ins", "#10b981"],
  ["Goals", "#f59e0b"],
  ["Issues", "#6366f1"],
  ["Reviews", "#f43f5e"],
  ["Recognition", "#8b5cf6"],
  ["Invoices", "#14b8a6"],
];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #171241 0%, #221a5c 55%, #4a3fc4 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* The LoomWork woven mark, inverted for the dark background (see public/loomwork-mark.svg). */}
          <svg width="60" height="60" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="15" fill="#ffffff" />
            <path d="M14 23H50M14 41H50" stroke="#a5b4fc" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M23 14V50M41 14V50" stroke="#ffffff" strokeWidth="12" fill="none" />
            <path d="M23 14V50M41 14V50" stroke="#4338ca" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M16.5 41H29.5M34.5 23H47.5" stroke="#ffffff" strokeWidth="12" fill="none" />
            <path d="M14 41H31M33 23H50" stroke="#a5b4fc" strokeWidth="7" strokeLinecap="round" fill="none" />
          </svg>
          <div style={{ fontSize: 34, fontWeight: 600 }}>{brand.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2.5, lineHeight: 1.02, maxWidth: 900 }}>
            Know what your team shipped today.
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {CHIPS.map(([label, color]) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 18px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.18)",
                  fontSize: 22,
                }}
              >
                <div style={{ width: 12, height: 12, borderRadius: 999, background: color }} />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
