import "server-only"

import mammoth from "mammoth"
import { extractText, getDocumentProxy } from "unpdf"

export class UnsupportedFileError extends Error {
  constructor(name: string) {
    super(`Unsupported file: ${name}. Use PDF, DOCX, TXT, MD or JSON.`)
    this.name = "UnsupportedFileError"
  }
}

export type ExtractedSource =
  | { kind: "text"; text: string }
  | { kind: "json"; value: unknown; text: string }

const TEXT_EXTENSIONS = ["txt", "md", "markdown"]

function extensionOf(name: string): string {
  return name.toLowerCase().split(".").pop() ?? ""
}

/** Normalizes whitespace the way PDF extraction tends to break it */
export function cleanText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export async function extractSource(file: File): Promise<ExtractedSource> {
  const ext = extensionOf(file.name)
  const bytes = new Uint8Array(await file.arrayBuffer())

  if (ext === "pdf" || file.type === "application/pdf") {
    const pdf = await getDocumentProxy(bytes)
    const { text } = await extractText(pdf, { mergePages: true })
    return { kind: "text", text: cleanText(text) }
  }

  if (ext === "docx") {
    const { value } = await mammoth.extractRawText({
      buffer: Buffer.from(bytes),
    })
    return { kind: "text", text: cleanText(value) }
  }

  const raw = new TextDecoder().decode(bytes)
  if (ext === "json" || file.type === "application/json") {
    return { kind: "json", value: JSON.parse(raw), text: raw }
  }
  if (TEXT_EXTENSIONS.includes(ext) || file.type.startsWith("text/")) {
    return { kind: "text", text: cleanText(raw) }
  }
  throw new UnsupportedFileError(file.name)
}
