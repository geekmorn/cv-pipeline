import { CV_LABELS, CV_LOCALES, type CvLocale } from "./locale"

/** "2021-03" → "Mar 2021" (en) / "03.2021" (pl), "2021" → "2021" */
export function formatPartialDate(
  value: string,
  locale: CvLocale = "en",
): string {
  const [year, month] = value.split("-")
  if (!year) return ""
  const n = Number(month)
  return n >= 1 && n <= 12 ? CV_LABELS[locale].formatMonth(n, year) : year
}

/** end: null → "Present", "" → open (just start) */
export function formatPeriod(
  start: string,
  end: string | null,
  locale: CvLocale = "en",
): string {
  const from = formatPartialDate(start, locale)
  const to =
    end === null ? CV_LABELS[locale].present : formatPartialDate(end, locale)
  if (from && to) return `${from} – ${to}`
  return from || to
}

/** Month names of every CV language, matched by their first three letters */
const MONTH_LOOKUP = new Map(
  CV_LOCALES.flatMap((locale) =>
    CV_LABELS[locale].months.map((name, index) => {
      const value = String(index + 1).padStart(2, "0")
      return [name.toLowerCase().slice(0, 3), value] as const
    }),
  ),
)

function pad(month: string): string | null {
  const n = Number(month)
  return n >= 1 && n <= 12 ? String(n).padStart(2, "0") : null
}

/**
 * Accepts what people type: "2021", "2021-3", "03/2021", "3.2021",
 * "Mar 2021", "March 2021", "marzec 2021". Returns a partial date, "" for empty input,
 * or null when it can't be read.
 */
export function parseDateInput(input: string): string | null {
  const value = input.trim().toLowerCase()
  if (value === "") return ""
  let match = /^(\d{4})$/.exec(value)
  if (match) return match[1]!
  match = /^(\d{4})[-./\s](\d{1,2})$/.exec(value)
  if (match) {
    const month = pad(match[2]!)
    return month ? `${match[1]}-${month}` : null
  }
  match = /^(\d{1,2})[-./\s](\d{4})$/.exec(value)
  if (match) {
    const month = pad(match[1]!)
    return month ? `${match[2]}-${month}` : null
  }
  match = /^(\p{L}{3,})\.?\s+(\d{4})$/u.exec(value)
  if (match) {
    const month = MONTH_LOOKUP.get(match[1]!.slice(0, 3))
    return month ? `${match[2]}-${month}` : null
  }
  return null
}
