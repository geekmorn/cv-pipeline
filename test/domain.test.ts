import { describe, expect, test } from "bun:test"

import {
  cvDocumentSchema,
  emptyCv,
  formatPeriod,
  parseDateInput,
  parseRichText,
  sampleCv,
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

test("withProtocol", () => {
  expect(withProtocol("github.com/x")).toBe("https://github.com/x")
  expect(withProtocol("a@b.co")).toBe("mailto:a@b.co")
  expect(withProtocol("https://x.dev")).toBe("https://x.dev")
})
