import { z } from "zod"

import { CV_LABELS, localeSchema } from "./locale"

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

/** A user-defined section: free text and/or generic entries */
export const customEntrySchema = z.object({
  id,
  title: text,
  subtitle: text,
  location: text,
  start: partialDate,
  end: partialDate.nullable().default(""),
  description: text,
  bullets: list(bulletSchema),
})

export const customSectionSchema = z.object({
  /** Starts with "custom-", so it never clashes with a built-in key */
  id,
  title: text,
  text,
  entries: list(customEntrySchema),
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

export const cvDocumentSchema = z.object({
  version: z.literal(1).default(1),
  /** Language the CV is written in: picks headings, "Present", date format */
  locale: localeSchema.default("en"),
  basics: basicsSchema.prefault({}),
  summary: text,
  experience: list(experienceSchema),
  projects: list(projectSchema),
  education: list(educationSchema),
  skills: list(skillGroupSchema),
  certifications: list(certificationSchema),
  languages: list(languageSchema),
  custom: list(customSectionSchema),
  layout: z
    .object({
      /**
       * Render order of section ids (built-in keys and custom section ids);
       * sections missing here are appended in default order
       */
      order: list(z.string()),
      hidden: list(z.string()),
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
export type CvCustomEntry = z.infer<typeof customEntrySchema>
export type CvCustomSection = z.infer<typeof customSectionSchema>
export type SectionKey = z.infer<typeof sectionKeySchema>
/** A built-in section key or a custom section id */
export type SectionId = string

export function isBuiltinSection(id: SectionId): id is SectionKey {
  return (SECTION_KEYS as readonly string[]).includes(id)
}

export function findCustomSection(
  cv: CvDocument,
  id: SectionId,
): CvCustomSection | undefined {
  return cv.custom.find((section) => section.id === id)
}

/** Every section in render order, hidden ones included */
export function sectionOrder(cv: CvDocument): SectionId[] {
  const existing = new Set<SectionId>([
    ...SECTION_KEYS,
    ...cv.custom.map((section) => section.id),
  ])
  return [...new Set([...cv.layout.order, ...existing])].filter((id) =>
    existing.has(id),
  )
}

/** Visible sections in render order */
export function visibleSections(cv: CvDocument): SectionId[] {
  return sectionOrder(cv).filter((id) => !cv.layout.hidden.includes(id))
}

export function sectionTitle(cv: CvDocument, id: SectionId): string {
  if (isBuiltinSection(id)) {
    return cv.layout.titles[id]?.trim() || CV_LABELS[cv.locale].sections[id]
  }
  return findCustomSection(cv, id)?.title.trim() ?? ""
}

/** True when a section has nothing to print */
export function isSectionEmpty(cv: CvDocument, id: SectionId): boolean {
  if (id === "summary") return cv.summary.trim() === ""
  if (isBuiltinSection(id)) return cv[id].length === 0
  const section = findCustomSection(cv, id)
  return !section || (section.text.trim() === "" && !section.entries.length)
}
