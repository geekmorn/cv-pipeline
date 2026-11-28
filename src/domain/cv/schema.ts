import { z } from "zod"

/**
 * The CV document: content only, no layout. Every template renders this shape,
 * every importer produces it, every exporter reads it.
 *
 * Text fields may carry `**bold**` markers (see ./rich-text.ts); nothing else
 * is interpreted. Dates are "YYYY" or "YYYY-MM"; `end: null` means "present".
 */

const id = z.string().min(1)
const text = z.string().default("")
const list = <T extends z.ZodType>(item: T) => z.array(item).default([])

/** "2021", "2021-03" or "" (unknown) */
export const partialDate = z
  .string()
  .regex(/^(\d{4}(-(0[1-9]|1[0-2]))?)?$/, "Use YYYY or YYYY-MM")
  .default("")

export const linkSchema = z.object({
  id,
  label: text,
  url: text,
})

export const bulletSchema = z.object({
  id,
  text,
})

export const basicsSchema = z.object({
  name: text,
  headline: text,
  email: text,
  phone: text,
  location: text,
  website: text,
  links: list(linkSchema),
})

export const experienceSchema = z.object({
  id,
  company: text,
  role: text,
  location: text,
  start: partialDate,
  end: partialDate.nullable().default(""),
  description: text,
  bullets: list(bulletSchema),
  stack: list(z.string()),
})

export const educationSchema = z.object({
  id,
  institution: text,
  degree: text,
  field: text,
  location: text,
  start: partialDate,
  end: partialDate.nullable().default(""),
  details: text,
})

export const skillGroupSchema = z.object({
  id,
  name: text,
  items: list(z.string()),
})

export const projectSchema = z.object({
  id,
  name: text,
  url: text,
  description: text,
  bullets: list(bulletSchema),
  stack: list(z.string()),
})

export const languageSchema = z.object({
  id,
  language: text,
  level: text,
})

export const certificationSchema = z.object({
  id,
  name: text,
  issuer: text,
  date: partialDate,
  url: text,
})

export const SECTION_KEYS = [
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
  "certifications",
  "languages",
] as const

export const sectionKeySchema = z.enum(SECTION_KEYS)

export const SECTION_TITLES: Record<SectionKey, string> = {
  summary: "Summary",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
  certifications: "Certifications",
  languages: "Languages",
}

export const cvDocumentSchema = z.object({
  version: z.literal(1).default(1),
  basics: basicsSchema.prefault({}),
  summary: text,
  experience: list(experienceSchema),
  projects: list(projectSchema),
  education: list(educationSchema),
  skills: list(skillGroupSchema),
  certifications: list(certificationSchema),
  languages: list(languageSchema),
  layout: z
    .object({
      /** Render order; sections missing here are appended in default order */
      order: list(sectionKeySchema),
      hidden: list(sectionKeySchema),
      /** Per-section heading overrides, e.g. "Work history" */
      titles: z.partialRecord(sectionKeySchema, z.string()).default({}),
    })
    .prefault({}),
})

export type CvDocument = z.infer<typeof cvDocumentSchema>
export type CvBasics = z.infer<typeof basicsSchema>
export type CvLink = z.infer<typeof linkSchema>
export type CvBullet = z.infer<typeof bulletSchema>
export type CvExperience = z.infer<typeof experienceSchema>
export type CvEducation = z.infer<typeof educationSchema>
export type CvSkillGroup = z.infer<typeof skillGroupSchema>
export type CvProject = z.infer<typeof projectSchema>
export type CvLanguage = z.infer<typeof languageSchema>
export type CvCertification = z.infer<typeof certificationSchema>
export type SectionKey = z.infer<typeof sectionKeySchema>

/** Visible sections in render order */
export function visibleSections(cv: CvDocument): SectionKey[] {
  const order = [
    ...new Set([...cv.layout.order, ...SECTION_KEYS]),
  ] as SectionKey[]
  return order.filter((key) => !cv.layout.hidden.includes(key))
}

export function sectionTitle(cv: CvDocument, key: SectionKey): string {
  return cv.layout.titles[key]?.trim() || SECTION_TITLES[key]
}

/** True when a section has nothing to print */
export function isSectionEmpty(cv: CvDocument, key: SectionKey): boolean {
  if (key === "summary") return cv.summary.trim() === ""
  return cv[key].length === 0
}
