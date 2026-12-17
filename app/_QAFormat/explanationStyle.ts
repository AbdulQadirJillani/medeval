import localFont from "next/font/local"
import { cn } from "@/lib/utils"

// The look of the explanations in the owner's Bailey & Love claude.ai artifacts,
// shared by the Bailey & Love explanation and the private Markdown one. Literata
// is applied only inside explanations, never site-wide. It's the Latin slice of
// Google's variable font (weights 400-900, OFL, see fonts/OFL.txt), kept in the
// repo so a build never depends on reaching Google Fonts.
export const literata = localFont({
  src: "./fonts/literata-latin.woff2",
  weight: "400 900",
  style: "normal",
  display: "swap",
  // Not preloaded: every quiz page imports this, but keyless Past Papers
  // visitors never see an explanation. The browser fetches it on first use.
  preload: false,
  variable: "--font-literata",
  fallback: ["Georgia", "serif"],
  adjustFontFallback: "Times New Roman",
})

export const xpBox = cn(
  literata.variable,
  "mt-6 border-t border-input pt-5",
  "font-[family-name:var(--font-literata)] text-[17px] leading-[1.65] break-words",
)

// The site's own stack. Tailwind's font-sans points at an undefined
// --font-geist-sans, which inside an explanation would inherit Literata.
export const xpSans = "[font-family:ui-sans-serif,system-ui,sans-serif]"

export const xpHeading = cn(xpSans, "text-[15px] font-bold text-brand-ink")

export const xpObjective = "rounded-r-lg border-l-4 border-brand bg-accent/50 px-4 py-3"

// Cells keep a minimum width so a wide table scrolls (inside its wrapper)
// rather than squeezing its columns to a word each on phones
export const xpCells = cn(
  "[&_th]:min-w-28 [&_th]:border [&_th]:border-input [&_th]:bg-accent/60 [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold",
  "[&_td]:min-w-28 [&_td]:border [&_td]:border-input [&_td]:px-2.5 [&_td]:py-2 [&_td]:text-left [&_td]:align-top",
)

export const xpTable = cn(xpSans, "w-full border-collapse text-[15px] leading-snug", xpCells)
