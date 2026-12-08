"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Motion primitives for the marketing page. Every hook here honours prefers-reduced-motion by
 * jumping straight to its end state, and the CSS below switches every keyframe off for it.
 */

export { MOTION_CSS } from "./motion-css";

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Whether the element is on screen right now (`once` keeps it true after the first time). */
export function useInView<T extends Element>({ threshold = 0.2, once = true } = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, once]);
  return [ref, inView] as const;
}

/** Steps through `delays` (ms after `active` turns true); returns how many have elapsed. */
export function useSequence(active: boolean, delays: number[]) {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const key = delays.join(",");
  useEffect(() => {
    if (!active) return;
    if (reduced) {
      setStep(delays.length);
      return;
    }
    const timers = delays.map((d, i) => window.setTimeout(() => setStep((s) => Math.max(s, i + 1)), d));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, key]);
  return step;
}

/** Animates a number from `from` to `to` once `active` is true. */
export function useCountTo(active: boolean, from: number, to: number, ms = 900) {
  const reduced = usePrefersReducedMotion();
  const [v, setV] = useState(from);
  useEffect(() => {
    if (!active) return;
    if (reduced) {
      setV(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, reduced, from, to, ms]);
  return v;
}

/** Reveals `text` one character at a time once `active` is true. */
export function useTypewriter(active: boolean, text: string, cps = 45) {
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (reduced) {
      setN(text.length);
      return;
    }
    const id = window.setInterval(() => setN((c) => (c >= text.length ? c : c + 1)), 1000 / cps);
    return () => clearInterval(id);
  }, [active, reduced, text, cps]);
  return { shown: text.slice(0, n), done: n >= text.length };
}

/**
 * 0 → 1 as the element travels from `startAt` to `endAt` (fractions of the viewport height,
 * measured at the element's top). rAF-throttled; reduced motion pins it at 1.
 */
export function useScrollProgress<T extends HTMLElement>(startAt = 1, endAt = 0.3) {
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reduced) {
      setP(1);
      return;
    }
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const vh = window.innerHeight;
      const top = el.getBoundingClientRect().top;
      const v = (startAt * vh - top) / ((startAt - endAt) * vh);
      setP(Math.max(0, Math.min(1, v)));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [reduced, startAt, endAt]);
  return [ref, p] as const;
}

export const delay = (ms: number) => ({ animationDelay: `${ms}ms` });
