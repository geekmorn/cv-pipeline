import { z } from "zod"

import {
  type CvDocument,
  cvDocumentSchema,
  newBullet,
  newId,
} from "@/domain/cv"

/**
 * Deterministic JSON imports (no LLM):
 * - a cv-studio export (`version: 1` + `basics`)
 * - JSON Resume (https://jsonresume.org/schema)
 */

/** "2021-03-15" / "2021-03" / "2021" → "2021-03" / "2021-03" / "2021" */
export function toPartialDate(value: unknown): string {
  if (typeof value !== "string") return ""
  const match = /^(\d{4})(?:-(\d{2}))?/.exec(value.trim())
  if (!match) return ""
  return match[2] ? `${match[1]}-${match[2]}` : (match[1] ?? "")
}

const str = z.string().catch("")
const strList = z.array(z.string()).catch([])
const optionalList = <T extends z.ZodType>(item: T) =>
  z.array(item).optional().catch([])

const jsonResumeSchema = z.object({
  basics: z
    .object({
      name: str.optional(),
      label: str.optional(),
      email: str.optional(),
      phone: str.optional(),
      url: str.optional(),
      summary: str.optional(),
      location: z
        .object({
          city: str.optional(),
          region: str.optional(),
          countryCode: str.optional(),
        })
        .optional()
        .catch(undefined),
      profiles: optionalList(
        z.object({ network: str.optional(), url: str.optional() }),
      ),
    })
    .optional(),
  work: optionalList(
    z.object({
      name: str.optional(),
      position: str.optional(),
      location: str.optional(),
      startDate: str.optional(),
      endDate: str.optional(),
      summary: str.optional(),
      highlights: strList.optional(),
    }),
  ),
  education: optionalList(
    z.object({
      institution: str.optional(),
      area: str.optional(),
      studyType: str.optional(),
      startDate: str.optional(),
      endDate: str.optional(),
      score: str.optional(),
    }),
  ),
  skills: optionalList(
    z.object({ name: str.optional(), keywords: strList.optional() }),
  ),
  projects: optionalList(
    z.object({
      name: str.optional(),
      url: str.optional(),
      description: str.optional(),
      highlights: strList.optional(),
      keywords: strList.optional(),
    }),
  ),
  languages: optionalList(
    z.object({ language: str.optional(), fluency: str.optional() }),
  ),
  certificates: optionalList(
    z.object({
      name: str.optional(),
      issuer: str.optional(),
      date: str.optional(),
      url: str.optional(),
    }),
  ),
})

export function isCvStudioDocument(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    (value as { version: unknown }).version === 1 &&
    "basics" in value &&
    !("work" in value)
  )
}

export function isJsonResume(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    ("work" in value ||
      ("basics" in value &&
        typeof (value as { basics: unknown }).basics === "object" &&
        "label" in ((value as { basics: object }).basics ?? {})))
  )
}

export function fromJsonResume(value: unknown): CvDocument {
  const resume = jsonResumeSchema.parse(value)
  const basics = resume.basics ?? {}
  const location = [basics.location?.city, basics.location?.region]
    .filter(Boolean)
    .join(", ")
  const endDate = (end: string | undefined) =>
    end === undefined || end === "" ? null : toPartialDate(end)

  return cvDocumentSchema.parse({
    basics: {
      name: basics.name,
      headline: basics.label,
      email: basics.email,
      phone: basics.phone,
      location,
      website: basics.url,
      links: (basics.profiles ?? []).map((profile) => ({
        id: newId(),
        label: profile.network ?? "",
        url: profile.url ?? "",
      })),
    },
    summary: basics.summary,
    experience: (resume.work ?? []).map((work) => ({
      id: newId(),
      company: work.name,
      role: work.position,
      location: work.location,
      start: toPartialDate(work.startDate),
      end: endDate(work.endDate),
      description: work.summary,
      bullets: (work.highlights ?? []).map((text) => newBullet(text)),
    })),
    education: (resume.education ?? []).map((edu) => ({
      id: newId(),
      institution: edu.institution,
      degree: edu.studyType,
      field: edu.area,
      start: toPartialDate(edu.startDate),
      end: toPartialDate(edu.endDate),
      details: edu.score,
    })),
    skills: (resume.skills ?? []).map((skill) => ({
      id: newId(),
      name: skill.name,
      items: skill.keywords ?? [],
    })),
    projects: (resume.projects ?? []).map((project) => ({
      id: newId(),
      name: project.name,
      url: project.url,
      description: project.description,
      bullets: (project.highlights ?? []).map((text) => newBullet(text)),
      stack: project.keywords ?? [],
    })),
    languages: (resume.languages ?? []).map((lang) => ({
      id: newId(),
      language: lang.language,
      level: lang.fluency,
    })),
    certifications: (resume.certificates ?? []).map((cert) => ({
      id: newId(),
      name: cert.name,
      issuer: cert.issuer,
      date: toPartialDate(cert.date),
      url: cert.url,
    })),
  })
}

/** Returns null when the JSON is neither format */
export function importJson(value: unknown): CvDocument | null {
  if (isCvStudioDocument(value)) {
    // Fresh ids so two imports of the same file never share them
    return reassignIds(cvDocumentSchema.parse(value))
  }
  if (isJsonResume(value)) return fromJsonResume(value)
  return null
}

export function reassignIds(cv: CvDocument): CvDocument {
  const withId = <T extends { id: string }>(item: T): T => ({
    ...item,
    id: newId(),
  })
  return {
    ...cv,
    basics: { ...cv.basics, links: cv.basics.links.map(withId) },
    experience: cv.experience.map((item) => ({
      ...withId(item),
      bullets: item.bullets.map(withId),
    })),
    projects: cv.projects.map((item) => ({
      ...withId(item),
      bullets: item.bullets.map(withId),
    })),
    education: cv.education.map(withId),
    skills: cv.skills.map(withId),
    languages: cv.languages.map(withId),
    certifications: cv.certifications.map(withId),
  }
}
