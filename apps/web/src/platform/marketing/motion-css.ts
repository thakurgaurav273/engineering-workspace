/**
 * Keyframes and classes for the marketing pages. A plain module (no "use client"), so server
 * layouts can inline it. Everything is switched off under prefers-reduced-motion.
 */
export const MOTION_CSS = `
@keyframes lp-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes lp-word { from { opacity: 0; transform: translateY(.35em); filter: blur(10px); } to { opacity: 1; transform: none; filter: blur(0); } }
@keyframes lp-pop { 0% { transform: scale(.6); } 60% { transform: scale(1.15); } 100% { transform: scale(1); } }
@keyframes lp-flash { from { background: color-mix(in oklab, var(--primary) 16%, transparent); } to { background: transparent; } }
@keyframes lp-toast { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes lp-swap { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: none; } }
@keyframes lp-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes lp-caret { 50% { opacity: 0; } }
@keyframes lp-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.lp-rise { animation: lp-rise .7s cubic-bezier(.2,.7,.2,1) both; }
.lp-word { display: inline-block; animation: lp-word .8s cubic-bezier(.2,.7,.2,1) both; }
.lp-pop { animation: lp-pop .35s ease-out both; }
.lp-flash { animation: lp-flash 1.6s ease-out both; }
.lp-toast { animation: lp-toast .4s cubic-bezier(.2,.7,.2,1) both; }
.lp-swap { animation: lp-swap .5s cubic-bezier(.2,.7,.2,1) both; }
.lp-progress { transform-origin: left; animation: lp-progress linear both; }
.lp-caret { animation: lp-caret 1s steps(1) infinite; }
.lp-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: lp-draw 1.6s cubic-bezier(.6,0,.3,1) forwards; }
@media (prefers-reduced-motion: reduce) {
  .lp-rise, .lp-word, .lp-pop, .lp-flash, .lp-toast, .lp-swap, .lp-caret { animation: none !important; }
  .lp-draw { animation: none !important; stroke-dashoffset: 0; }
  .lp-progress { display: none; }
  .lp-bar { transition: none !important; }
}
`;
