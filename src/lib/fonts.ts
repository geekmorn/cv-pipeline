import { IBM_Plex_Sans, Inter, Roboto, Source_Serif_4 } from "next/font/google"

import type { FontId } from "@/domain/cv"

export const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
})

export const roboto = Roboto({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-roboto",
})

export const sourceSerif = Source_Serif_4({
  subsets: ["latin", "cyrillic"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
})

export const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-ibm-plex",
})

export const fontVariables = [
  inter.variable,
  roboto.variable,
  sourceSerif.variable,
  ibmPlex.variable,
].join(" ")

export const CV_FONTS: Record<FontId, { label: string; css: string }> = {
  inter: { label: "Inter", css: "var(--font-inter), system-ui, sans-serif" },
  roboto: { label: "Roboto", css: "var(--font-roboto), Arial, sans-serif" },
  "source-serif": {
    label: "Source Serif",
    css: "var(--font-source-serif), Georgia, serif",
  },
  "ibm-plex": {
    label: "IBM Plex Sans",
    css: "var(--font-ibm-plex), system-ui, sans-serif",
  },
}
