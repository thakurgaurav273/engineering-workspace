import type { ReactNode } from "react";

// Invite links are personal; keep them out of search results.
export const metadata = { title: "Accept your invite", robots: { index: false, follow: false } };

export default function AcceptInviteLayout({ children }: { children: ReactNode }) {
  return children;
}
