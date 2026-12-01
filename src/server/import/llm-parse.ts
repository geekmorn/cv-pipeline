import "server-only"

import { generateText, Output } from "ai"

import type { CvDocument } from "@/domain/cv"
import { getModel } from "@/server/llm/model"

import { extractionSchema, toCvDocument } from "./extraction-schema"

const SYSTEM = `You convert the plain text of a CV/resume into structured data.

Rules:
- Copy the candidate's wording. Do not rewrite, summarize, translate, embellish or invent anything.
- Every fact must come from the text. Unknown fields are null; missing lists are [].
- Dates: "YYYY-MM" when the month is known, "YYYY" otherwise, null when absent. A current role ("Present", "Now", "current", "obecnie", "do teraz") has end = null and isCurrent = true.
- Experience bullets: one item per achievement/responsibility line, without the leading bullet character. A paragraph that is not a list goes to "description".
- If one company lists several roles, emit one experience entry per role.
- Skills: keep the groups the CV uses (e.g. "Languages", "Frameworks"); ungrouped skills go to a single group named "Skills".
- Links: LinkedIn, GitHub, portfolio etc. with a short label; the personal site goes to "website".
- "headline" is the title line under the name (e.g. "Senior Backend Engineer"), if present.
- "locale": the language the CV is written in ("en" English, "pl" Polish, "other" for anything else).
- Text extracted from PDFs may have broken line wraps: join lines that belong to the same sentence.`

export type LlmParseResult = {
  cv: CvDocument
  modelId: string
  usage: { inputTokens?: number; outputTokens?: number }
}

export async function parseCvWithLlm(text: string): Promise<LlmParseResult> {
  const { model, id } = getModel()
  const { output, usage } = await generateText({
    model,
    system: SYSTEM,
    prompt: `CV text:\n"""\n${text}\n"""`,
    output: Output.object({ schema: extractionSchema }),
    temperature: 0,
  })
  return {
    cv: toCvDocument(output),
    modelId: id,
    usage: { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens },
  }
}
