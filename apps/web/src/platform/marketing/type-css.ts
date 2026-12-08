/**
 * Marketing type scale - a fluid modular scale (the Utopia method).
 *
 *   phones  (360px):  16px body, ratio 1.2  (Minor Third)
 *   desktop (1280px): 17px body, ratio 1.25 (Major Third)
 *
 * Step n is body x ratio^n at each end, and clamp() slides between the two with the viewport,
 * so every size on the page is a step of the same scale rather than a one-off pixel value:
 *
 *   --step-m1  13.3 -> 13.6px   small print, chips, nav
 *   --step-0   16.0 -> 17.0px   body
 *   --step-1   19.2 -> 21.2px   lead paragraphs, small headings
 *   --step-2   23.0 -> 26.6px   card and block headings
 *   --step-3   27.6 -> 33.2px   feature headings, statement, prices
 *   --step-4   33.2 -> 41.5px   section headings
 *   --step-5   39.8 -> 51.9px   page titles
 *   --step-6   47.8 -> 64.8px   home hero
 *
 * Plain CSS outside Tailwind's layers, so it wins over any text-* utility left in the markup.
 */
export const TYPE_CSS = `
.mk-root {
  --step-m1: clamp(0.8333rem, 0.8268rem + 0.0290vw, 0.8500rem);
  --step-0:  clamp(1.0000rem, 0.9755rem + 0.1087vw, 1.0625rem);
  --step-1:  clamp(1.2000rem, 1.1499rem + 0.2228vw, 1.3281rem);
  --step-2:  clamp(1.4400rem, 1.3539rem + 0.3829vw, 1.6602rem);
  --step-3:  clamp(1.7280rem, 1.5921rem + 0.6038vw, 2.0752rem);
  --step-4:  clamp(2.0736rem, 1.8700rem + 0.9050vw, 2.5940rem);
  --step-5:  clamp(2.4883rem, 2.1932rem + 1.3116vw, 3.2425rem);
  --step-6:  clamp(2.9860rem, 2.5684rem + 1.8559vw, 4.0531rem);
  font-family: var(--font-mk-body), "Inter", ui-sans-serif, system-ui, sans-serif;
  font-size: var(--step-0);
  line-height: 1.6;
}
.mk-display {
  font-family: var(--font-mk-display), var(--font-mk-body), ui-sans-serif, system-ui, sans-serif;
  font-weight: 600;
  font-optical-sizing: auto;
  text-wrap: balance;
}

/* Size steps. Line height tightens and tracking closes up as the size grows. */
.t-m1 { font-size: var(--step-m1); line-height: 1.5; }
.t-0  { font-size: var(--step-0);  line-height: 1.6; }
.t-1  { font-size: var(--step-1);  line-height: 1.45; }
.t-2  { font-size: var(--step-2);  line-height: 1.2;  letter-spacing: -0.01em; }
.t-3  { font-size: var(--step-3);  line-height: 1.1;  letter-spacing: -0.02em; }
.t-4  { font-size: var(--step-4);  line-height: 1.04; letter-spacing: -0.025em; }
.t-5  { font-size: var(--step-5);  line-height: 1;    letter-spacing: -0.03em; }
.t-6  { font-size: var(--step-6);  line-height: .95;  letter-spacing: -0.035em; }

/* Semantic names used in the markup, each mapped to a step. */
.mk-hero      { font-size: var(--step-6); line-height: 1;    letter-spacing: -0.03em; font-weight: 700; }
.mk-h1        { font-size: var(--step-5); line-height: 1;    letter-spacing: -0.03em; }
.mk-h2        { font-size: var(--step-4); line-height: 1.04; letter-spacing: -0.025em; }
.mk-h3        { font-size: var(--step-3); line-height: 1.1;  letter-spacing: -0.02em; }
.mk-h4        { font-size: var(--step-2); line-height: 1.2;  letter-spacing: -0.01em; }
.mk-statement { font-size: var(--step-3); line-height: 1.25; letter-spacing: -0.015em; font-weight: 500; }
.mk-lead      { font-size: var(--step-1); line-height: 1.5; }
.mk-body      { font-size: var(--step-0); line-height: 1.6; }

/* Product pictures keep the app's own font and sizes, so they look like the real thing. */
.mk-frame { font-family: "Inter", ui-sans-serif, system-ui, sans-serif; font-size: 13px; line-height: 1.5; font-feature-settings: "cv11", "ss01"; }
`;
