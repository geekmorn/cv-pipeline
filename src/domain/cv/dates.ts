const MONTHS = [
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
]

/** "2021-03" → "Mar 2021", "2021" → "2021" */
export function formatPartialDate(value: string): string {
  const [year, month] = value.split("-")
  if (!year) return ""
  const name = month ? MONTHS[Number(month) - 1] : undefined
  return name ? `${name} ${year}` : year
}

/** end: null → "Present", "" → open (just start) */
export function formatPeriod(start: string, end: string | null): string {
  const from = formatPartialDate(start)
  const to = end === null ? "Present" : formatPartialDate(end)
  if (from && to) return `${from} – ${to}`
  return from || to
}

const MONTH_LOOKUP = new Map(
  MONTHS.flatMap((name, index) => {
    const value = String(index + 1).padStart(2, "0")
    return [[name.toLowerCase(), value] as const]
  }),
)

function pad(month: string): string | null {
  const n = Number(month)
  return n >= 1 && n <= 12 ? String(n).padStart(2, "0") : null
}

/**
 * Accepts what people type: "2021", "2021-3", "03/2021", "3.2021",
 * "Mar 2021", "March 2021". Returns a partial date, "" for empty input,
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
  match = /^([a-z]{3,})\.?\s+(\d{4})$/.exec(value)
  if (match) {
    const month = MONTH_LOOKUP.get(match[1]!.slice(0, 3))
    return month ? `${match[2]}-${month}` : null
  }
  return null
}
