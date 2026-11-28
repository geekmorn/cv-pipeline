export type RichSegment = { text: string; bold: boolean }

/** Splits `**bold**` markers; an unmatched `**` is printed literally */
export function parseRichText(source: string): RichSegment[] {
  const parts = source.split("**")
  if (parts.length % 2 === 0) {
    // Odd number of markers: treat the last one as literal text
    const last = parts.pop() ?? ""
    parts[parts.length - 1] += `**${last}`
  }
  return parts
    .map((text, index) => ({ text, bold: index % 2 === 1 }))
    .filter((segment) => segment.text !== "")
}

export function stripRichText(source: string): string {
  return parseRichText(source)
    .map((segment) => segment.text)
    .join("")
}
