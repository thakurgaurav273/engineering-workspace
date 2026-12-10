"use client";

import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { cn } from "@grovyn/utils";
import { brand } from "@/shared/lib/brand";

/**
 * "Install the app" for phones and desktops. Chrome, Edge and Android browsers fire
 * `beforeinstallprompt` when the site can be installed (manifest.ts + icons); we keep that event
 * and show it from our own button. iOS Safari has no prompt, so there we explain the Share ->
 * Add to Home Screen steps instead. Nothing renders once the app runs installed.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios =
    /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

/** "prompt" = we can show the browser's install dialog; "ios" = show manual steps; null = nothing. */
export function useInstallApp() {
  const [mode, setMode] = useState<"prompt" | "ios" | null>(null);

  useEffect(() => {
    const update = () => {
      if (isStandalone()) setMode(null);
      else if (deferred) setMode("prompt");
      else if (isIosSafari()) setMode("ios");
      else setMode(null);
    };
    update();
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    deferred = null;
    listeners.forEach((l) => l());
  };

  return { mode, install };
}

/** A quiet text link (sign-in page footer, user menu). Renders nothing when there's nothing to offer. */
export function InstallAppLink({ className }: { className?: string }) {
  const { mode, install } = useInstallApp();
  const [showSteps, setShowSteps] = useState(false);

  if (!mode) return null;

  if (mode === "prompt") {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={cn("inline-flex items-center gap-1.5 hover:text-foreground", className)}
      >
        <Download className="h-3.5 w-3.5" />
        Install the {brand.name} app
      </button>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setShowSteps((s) => !s)}
        aria-expanded={showSteps}
        className="inline-flex items-center gap-1.5 hover:text-foreground"
      >
        <Download className="h-3.5 w-3.5" />
        Install the {brand.name} app
      </button>
      {showSteps ? (
        <p className="mt-1.5 leading-relaxed">
          In Safari, tap <Share className="inline h-3.5 w-3.5 -translate-y-px" aria-label="Share" />{" "}
          Share, then <span className="font-medium text-foreground">Add to Home Screen</span>.
        </p>
      ) : null}
    </div>
  );
}
