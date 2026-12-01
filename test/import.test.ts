import { describe, expect, test } from "bun:test"

import { sampleCv } from "@/domain/cv"
import {
  type Extraction,
  toCvDocument,
} from "@/server/import/extraction-schema"
import { importJson, toPartialDate } from "@/server/import/json-import"

describe("toPartialDate", () => {
  test("trims days, keeps year-only", () => {
    expect(toPartialDate("2021-03-15")).toBe("2021-03")
    expect(toPartialDate("2021")).toBe("2021")
    expect(toPartialDate(undefined)).toBe("")
    expect(toPartialDate("garbage")).toBe("")
  })
})

describe("importJson", () => {
  test("cv-studio export gets fresh ids", () => {
    const original = sampleCv()
    const imported = importJson(JSON.parse(JSON.stringify(original)))!
    expect(imported.basics.name).toBe(original.basics.name)
    expect(imported.experience[0]!.id).not.toBe(original.experience[0]!.id)
    expect(imported.experience[0]!.bullets[0]!.text).toBe(
      original.experience[0]!.bullets[0]!.text,
    )
  })

  test("JSON Resume", () => {
    const cv = importJson({
      basics: {
        name: "Jane",
        label: "Engineer",
        location: { city: "Berlin", countryCode: "DE" },
        profiles: [{ network: "GitHub", url: "https://github.com/jane" }],
      },
      work: [
        {
          name: "Acme",
          position: "Dev",
          startDate: "2020-01-01",
          highlights: ["Did **things**"],
        },
        { name: "Old", position: "Intern", startDate: "2018", endDate: "2019" },
      ],
      skills: [{ name: "Langs", keywords: ["Go", "TS"] }],
      education: [{ institution: "TU", studyType: "MSc", area: "CS" }],
    })!
    expect(cv.basics).toMatchObject({
      name: "Jane",
      headline: "Engineer",
      location: "Berlin",
    })
    expect(cv.basics.links[0]).toMatchObject({ label: "GitHub" })
    expect(cv.experience[0]).toMatchObject({
      company: "Acme",
      start: "2020-01",
      end: null,
    })
    expect(cv.experience[1]!.end).toBe("2019")
    expect(cv.experience[0]!.bullets[0]!.text).toBe("Did **things**")
    expect(cv.skills[0]!.items).toEqual(["Go", "TS"])
    expect(cv.education[0]).toMatchObject({ degree: "MSc", field: "CS" })
  })

  test("unknown JSON", () => {
    expect(importJson({ foo: 1 })).toBeNull()
  })
})

test("LLM extraction maps to a valid document", () => {
  const extraction: Extraction = {
    locale: "pl",
    basics: {
      name: " Jane ",
      headline: null,
      email: "j@x.dev",
      phone: null,
      location: null,
      website: null,
      links: [{ label: "LinkedIn", url: "linkedin.com/in/j" }],
    },
    summary: null,
    experience: [
      {
        company: "Acme",
        role: "Dev",
        location: null,
        start: "2021-02",
        end: "2023-01",
        isCurrent: true,
        description: null,
        bullets: ["Built X", ""],
        stack: ["Go"],
      },
    ],
    projects: [],
    education: [],
    skills: [{ name: "Skills", items: ["Go"] }],
    languages: [{ language: "English", level: null }],
    certifications: [],
  }
  const cv = toCvDocument(extraction)
  expect(cv.basics.name).toBe("Jane")
  expect(cv.summary).toBe("")
  expect(cv.experience[0]!.end).toBeNull()
  expect(cv.experience[0]!.bullets).toHaveLength(1)
  expect(cv.basics.links[0]!.id).toBeTruthy()
  expect(cv.locale).toBe("pl")
})
