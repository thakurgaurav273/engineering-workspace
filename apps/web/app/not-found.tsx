import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-5 text-foreground">
      <div className="max-w-md text-center">
        <div className="text-[13px] font-semibold tabular-nums text-foreground/50">404</div>
        <h1 className="mt-3 text-[34px] font-semibold tracking-[-0.03em]">This page doesn't exist.</h1>
        <p className="mt-3 text-[16px] leading-[1.6] text-foreground/70">
          The link may be old or mistyped. Head back to the start, or sign in to get to your workspace.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/" className="rounded-md bg-primary px-4 py-2.5 text-[14px] font-semibold text-primary-foreground hover:opacity-90">
            Go to the home page
          </Link>
          <Link href="/login" className="rounded-md border border-border px-4 py-2.5 text-[14px] font-medium hover:bg-accent">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
