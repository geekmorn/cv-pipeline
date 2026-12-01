import { z } from "zod"

import type { SectionKey } from "./schema"

/**
 * The language a CV is written in. It picks the words the templates add
 * around the content (section headings, "Present", month names), not the
 * app UI and not the content itself.
 */

export const CV_LOCALES = ["en", "pl"] as const
export const localeSchema = z.enum(CV_LOCALES)
export type CvLocale = z.infer<typeof localeSchema>

export const LOCALE_NAMES: Record<CvLocale, string> = {
  en: "English",
  pl: "Polski",
}

export type CvLabels = {
  sections: Record<SectionKey, string>
  present: string
  /** Short month names, January first */
  months: readonly string[]
  /** How a "YYYY-MM" date reads */
  formatMonth: (month: number, year: string) => string
  stack: string
  namePlaceholder: string
}

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

const PL_MONTHS = [
  "sty",
  "lut",
  "mar",
  "kwi",
  "maj",
  "cze",
  "lip",
  "sie",
  "wrz",
  "paź",
  "lis",
  "gru",
] as const

export const CV_LABELS: Record<CvLocale, CvLabels> = {
  en: {
    sections: {
      summary: "Summary",
      experience: "Experience",
      projects: "Projects",
      education: "Education",
      skills: "Skills",
      certifications: "Certifications",
      languages: "Languages",
    },
    present: "Present",
    months: EN_MONTHS,
    formatMonth: (month, year) => `${EN_MONTHS[month - 1]} ${year}`,
    stack: "Stack",
    namePlaceholder: "Your Name",
  },
  pl: {
    sections: {
      summary: "Podsumowanie",
      experience: "Doświadczenie zawodowe",
      projects: "Projekty",
      education: "Wykształcenie",
      skills: "Umiejętności",
      certifications: "Certyfikaty",
      languages: "Języki obce",
    },
    present: "obecnie",
    months: PL_MONTHS,
    // "03.2021" is how Polish CVs write it
    formatMonth: (month, year) => `${String(month).padStart(2, "0")}.${year}`,
    stack: "Technologie",
    namePlaceholder: "Imię i nazwisko",
  },
}
