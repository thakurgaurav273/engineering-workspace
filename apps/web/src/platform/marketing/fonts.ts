import { Bricolage_Grotesque, DM_Sans } from "next/font/google";

/**
 * Marketing typefaces, self-hosted by next/font at build time (the browser never calls Google).
 * - Bricolage Grotesque for headlines. Its optical-size axis gives it more character the
 *   larger it's set, so big headlines read clearly differently from body text.
 * - DM Sans for body copy, links and buttons.
 * The app itself, and the product pictures on these pages, stay on Inter (see `.mk-frame`).
 * Apply both `.variable` classes on a wrapper of every marketing page; ./type-css reads them.
 */
export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz", "wdth"],
  variable: "--font-mk-display",
});

export const bodyFont = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz"],
  variable: "--font-mk-body",
});

export const marketingFontVars = `${displayFont.variable} ${bodyFont.variable}`;
