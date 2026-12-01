import { describe, expect, test } from "bun:test"

import {
  cvDocumentSchema,
  emptyCv,
  formatPeriod,
  isSectionEmpty,
  parseDateInput,
  parseRichText,
  sampleCv,
  sectionTitle,
  visibleSections,
  withProtocol,
} from "@/domain/cv"

describe("parseDateInput", () => {
  test.each([
    ["", ""],
    ["2021", "2021"],
    ["2021-3", "2021-03"],
    ["2021.11", "2021-11"],
    ["03/2021", "2021-03"],
    ["Mar 2021", "2021-03"],
    ["september 2019", "2019-09"],
    ["paź 2020", "2020-10"],
    ["styczeń 2020", "2020-01"],
  ])("%p → %p", (input, expected) => {
    expect(parseDateInput(input)).toBe(expected)
  })

  test.each(["2021-13", "13/2021", "soon", "21"])("rejects %p", (input) => {
    expect(parseDateInput(input)).toBeNull()
  })
})

describe("formatPeriod", () => {
  test("present and partial dates", () => {
    expect(formatPeriod("2022-02", null)).toBe("Feb 2022 – Present")
    expect(formatPeriod("2014", "2018")).toBe("2014 – 2018")
    expect(formatPeriod("2014", "")).toBe("2014")
    expect(formatPeriod("", "")).toBe("")
  })

  test("polish", () => {
    expect(formatPeriod("2022-02", null, "pl")).toBe("02.2022 – obecnie")
    expect(formatPeriod("2014", "2018-09", "pl")).toBe("2014 – 09.2018")
  })
})

describe("parseRichText", () => {
  test("bold markers", () => {
    expect(parseRichText("Cut costs by **35%** fast")).toEqual([
      { text: "Cut costs by ", bold: false },
      { text: "35%", bold: true },
      { text: " fast", bold: false },
    ])
  })

  test("unmatched marker stays literal", () => {
    const text = parseRichText("a **b")
      .map((s) => s.text)
      .join("")
    expect(text).toBe("a **b")
  })
})

describe("schema", () => {
  test("empty input gets every default", () => {
    const cv = cvDocumentSchema.parse({})
    expect(cv.basics.name).toBe("")
    expect(cv.experience).toEqual([])
    expect(cv.layout.order).toEqual([])
    expect(cv.locale).toBe("en")
    expect(emptyCv("X").basics.name).toBe("X")
  })

  test("sample is valid and round-trips", () => {
    const sample = sampleCv()
    expect(cvDocumentSchema.parse(JSON.parse(JSON.stringify(sample)))).toEqual(
      sample,
    )
  })

  test("visibleSections respects order and hidden", () => {
    const cv = cvDocumentSchema.parse({
      layout: { order: ["skills", "experience"], hidden: ["summary"] },
    })
    const keys = visibleSections(cv)
    expect(keys.slice(0, 2)).toEqual(["skills", "experience"])
    expect(keys).not.toContain("summary")
    expect(keys).toHaveLength(6)
  })
})

test("sectionTitle follows the CV language, custom titles win", () => {
  const cv = cvDocumentSchema.parse({
    locale: "pl",
    layout: { titles: { skills: "Stack" } },
  })
  expect(sectionTitle(cv, "experience")).toBe("Doświadczenie zawodowe")
  expect(sectionTitle(cv, "skills")).toBe("Stack")
  expect(sectionTitle({ ...cv, locale: "en" }, "experience")).toBe("Experience")
})

test("withProtocol", () => {
  expect(withProtocol("github.com/x")).toBe("https://github.com/x")
  expect(withProtocol("a@b.co")).toBe("mailto:a@b.co")
  expect(withProtocol("https://x.dev")).toBe("https://x.dev")
})

describe("custom sections", () => {
  const cv = cvDocumentSchema.parse({
    custom: [
      {
        id: "custom-a",
        title: "Volunteering",
        entries: [{ id: "e1", title: "Mentor", start: "2020" }],
      },
      { id: "custom-b", title: "Empty" },
    ],
    layout: {
      order: ["custom-a", "summary", "custom-gone"],
      hidden: ["skills"],
    },
  })

  test("join the order, unknown ids are dropped, new ones go last", () => {
    const keys = visibleSections(cv)
    expect(keys.slice(0, 2)).toEqual(["custom-a", "summary"])
    expect(keys.at(-1)).toBe("custom-b")
    expect(keys).not.toContain("custom-gone")
    expect(keys).not.toContain("skills")
  })

  test("title and emptiness", () => {
    expect(sectionTitle(cv, "custom-a")).toBe("Volunteering")
    expect(isSectionEmpty(cv, "custom-a")).toBe(false)
    expect(isSectionEmpty(cv, "custom-b")).toBe(true)
  })
})
