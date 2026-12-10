"use client";

import { useEffect, useSyncExternalStore } from "react";
import { isAuthenticated } from "@/platform/auth/auth";
import { HomeLanding } from "@/platform/registry/home-landing";
import { LandingPage } from "./landing-page";
import { isStandalone } from "@/platform/pwa/install-app";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/**
 * `/` serves two audiences. The server (and the first client render) always produces the public
 * landing page, so search engines and link previews see real content. Once the browser knows
 * the visitor is signed in, it swaps in their app instead. The root layout's inline script marks
 * signed-in visitors before paint and hides the landing page meanwhile, so they never see it flash.
 */
export function HomeSwitch() {
  const authed = useSyncExternalStore(subscribe, isAuthenticated, () => false);

  useEffect(() => {
    // Signed out since the page loaded (or the token is gone): stop hiding the landing page.
    // Reads storage directly: during hydration `authed` is still the server's `false`.
    if (!isAuthenticated()) delete document.documentElement.dataset.authed;
    // The installed app is for using the product, not reading about it.
    if (!authed && !isAuthenticated() && isStandalone()) window.location.replace("/login");
  }, [authed]);

  return authed ? <HomeLanding /> : <LandingPage />;
}
