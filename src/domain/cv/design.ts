import { z } from "zod"

/** How a CV looks: kept apart from content so one CV can switch templates */

export const TEMPLATE_IDS = ["classic", "modern", "compact"] as const
export const FONT_IDS = ["inter", "roboto", "source-serif", "ibm-plex"] as const

export const designSchema = z.object({
  template: z.enum(TEMPLATE_IDS).default("classic"),
  accent: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default("#1f2937"),
  font: z.enum(FONT_IDS).default("inter"),
  /** Base font size in pt */
  fontSize: z.number().min(8).max(13).default(10.5),
  /** Vertical rhythm multiplier */
  spacing: z.number().min(0.7).max(1.5).default(1),
  paper: z.enum(["A4", "Letter"]).default("A4"),
  /** Show tech stack line under experience / projects */
  showStack: z.boolean().default(true),
})

export type CvDesign = z.infer<typeof designSchema>
export type TemplateId = (typeof TEMPLATE_IDS)[number]
export type FontId = (typeof FONT_IDS)[number]

export const DEFAULT_DESIGN: CvDesign = designSchema.parse({})

export const ACCENT_PRESETS = [
  "#1f2937",
  "#1d4ed8",
  "#0f766e",
  "#7c3aed",
  "#b91c1c",
  "#c2410c",
] as const
