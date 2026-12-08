import type { ReactNode } from "react";

export const metadata = {
  title: "Sign in",
  description: "Sign in to your workspace, or create an organization for your team.",
  alternates: { canonical: "/login" },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
