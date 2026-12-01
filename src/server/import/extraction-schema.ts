import { z } from "zod"

import {
  CV_LOCALES,
  type CvDocument,
  cvDocumentSchema,
  newBullet,
  newId,
} from "@/domain/cv"

import { toPartialDate } from "./json-import"

/**
 * What the LLM fills in. Strict structured outputs need every key required,
 * so optional facts are nullable instead, and there are no ids or defaults:
 * toCvDocument() adds those.
 */
const s = z.string().nullable()

export const extractionSchema = z.object({
  locale: z
    .enum([...CV_LOCALES, "other"])
    .describe("Language the CV is written in"),
  basics: z.object({
    name: s,
    headline: s,
    email: s,
    phone: s,
    location: s,
    website: s,
    links: z.array(z.object({ label: z.string(), url: z.string() })),
  }),
  summary: s,
  experience: z.array(
    z.object({
      company: s,
      role: s,
      location: s,
      start: s.describe("YYYY-MM or YYYY"),
      end: s.describe("YYYY-MM or YYYY; null if current or unknown"),
      isCurrent: z.boolean(),
      description: s,
      bullets: z.array(z.string()),
      stack: z.array(z.string()).describe("Technologies named for this role"),
    }),
  ),
  projects: z.array(
    z.object({
      name: s,
      url: s,
      description: s,
      bullets: z.array(z.string()),
      stack: z.array(z.string()),
    }),
  ),
  education: z.array(
    z.object({
      institution: s,
      degree: s,
      field: s,
      location: s,
      start: s,
      end: s,
      details: s,
    }),
  ),
  skills: z.array(z.object({ name: z.string(), items: z.array(z.string()) })),
  languages: z.array(z.object({ language: z.string(), level: s })),
  certifications: z.array(
    z.object({ name: z.string(), issuer: s, date: s, url: s }),
  ),
})

export type Extraction = z.infer<typeof extractionSchema>

const v = (value: string | null | undefined) => value?.trim() ?? ""

export function toCvDocument(extraction: Extraction): CvDocument {
  const { basics } = extraction
  return cvDocumentSchema.parse({
    locale: extraction.locale === "other" ? "en" : extraction.locale,
    basics: {
      name: v(basics.name),
      headline: v(basics.headline),
      email: v(basics.email),
      phone: v(basics.phone),
      location: v(basics.location),
      website: v(basics.website),
      links: basics.links.map((link) => ({ id: newId(), ...link })),
    },
    summary: v(extraction.summary),
    experience: extraction.experience.map((item) => ({
      id: newId(),
      company: v(item.company),
      role: v(item.role),
      location: v(item.location),
      start: toPartialDate(item.start),
      end: item.isCurrent ? null : toPartialDate(item.end),
      description: v(item.description),
      bullets: item.bullets.filter(Boolean).map((text) => newBullet(text)),
      stack: item.stack,
    })),
    projects: extraction.projects.map((item) => ({
      id: newId(),
      name: v(item.name),
      url: v(item.url),
      description: v(item.description),
      bullets: item.bullets.filter(Boolean).map((text) => newBullet(text)),
      stack: item.stack,
    })),
    education: extraction.education.map((item) => ({
      id: newId(),
      institution: v(item.institution),
      degree: v(item.degree),
      field: v(item.field),
      location: v(item.location),
      start: toPartialDate(item.start),
      end: toPartialDate(item.end),
      details: v(item.details),
    })),
    skills: extraction.skills.map((group) => ({ id: newId(), ...group })),
    languages: extraction.languages.map((item) => ({
      id: newId(),
      language: item.language,
      level: v(item.level),
    })),
    certifications: extraction.certifications.map((item) => ({
      id: newId(),
      name: item.name,
      issuer: v(item.issuer),
      date: toPartialDate(item.date),
      url: v(item.url),
    })),
  })
}
