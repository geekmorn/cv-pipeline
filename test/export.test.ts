import { expect, test } from "bun:test"

import { cvDocumentSchema, sampleCv } from "@/domain/cv"
import { toMarkdown } from "@/server/export/markdown"

test("markdown export", () => {
  const md = toMarkdown(sampleCv())
  expect(md).toStartWith("# Alex Example\n")
  expect(md).toContain("## Experience")
  expect(md).toContain("### Senior Backend Engineer — Acme Logistics")
  expect(md).toContain("_Feb 2022 – Present · Remote_")
  expect(md).toContain("- **Languages:** TypeScript")
})

test("markdown skips hidden and empty sections, uses custom titles", () => {
  const cv = cvDocumentSchema.parse({
    ...sampleCv(),
    layout: { hidden: ["projects"], titles: { experience: "Work history" } },
  })
  const md = toMarkdown(cv)
  expect(md).not.toContain("## Projects")
  expect(md).not.toContain("## Certifications")
  expect(md).toContain("## Work history")
})

test("markdown in polish", () => {
  const md = toMarkdown({ ...sampleCv(), locale: "pl" })
  expect(md).toContain("## Doświadczenie zawodowe")
  expect(md).toContain("_02.2022 – obecnie · Remote_")
  expect(md).toContain("Technologie: Node.js")
})

test("markdown exports custom sections in order", () => {
  const cv = cvDocumentSchema.parse({
    ...sampleCv(),
    custom: [
      {
        id: "custom-a",
        title: "Volunteering",
        text: "Weekend **mentor**.",
        entries: [
          { id: "e1", title: "Mentor", subtitle: "Code Club", start: "2020" },
        ],
      },
    ],
    layout: { order: ["custom-a"] },
  })
  const md = toMarkdown(cv)
  expect(md).toContain("## Volunteering\n\nWeekend **mentor**.")
  expect(md).toContain("### Mentor — Code Club\n\n_2020_")
  expect(md.indexOf("## Volunteering")).toBeLessThan(md.indexOf("## Summary"))
})
