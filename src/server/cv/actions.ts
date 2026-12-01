"use server"

import { refresh, revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import {
  type CvDesign,
  type CvDocument,
  cvDocumentSchema,
  designSchema,
  emptyCv,
  localeSchema,
  sampleCv,
} from "@/domain/cv"
import { extractSource } from "@/server/import/extract-text"
import { importJson } from "@/server/import/json-import"
import { parseCvWithLlm } from "@/server/import/llm-parse"
import { isLlmConfigured } from "@/server/llm/model"

import * as repo from "./repository"

export type ActionResult = { ok: true } | { ok: false; error: string }

const MAX_UPLOAD = 10 * 1024 * 1024

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export async function createBlankCv(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim() || "Untitled CV"
  const fromExample = formData.get("example") === "on"
  const locale = localeSchema.catch("en").parse(formData.get("locale"))
  const cv = await repo.createCv({
    title,
    data: { ...(fromExample ? sampleCv() : emptyCv()), locale },
  })
  revalidatePath("/")
  redirect(`/cv/${cv.id}`)
}

export type ImportState = { error?: string } | undefined

/**
 * CV import: a file (PDF, DOCX, TXT, MD, JSON) or pasted text.
 * JSON in cv-studio or JSON Resume format is mapped directly; anything else
 * goes through the LLM parser.
 */
export async function importCv(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const file = formData.get("file")
  const pasted = String(formData.get("text") ?? "").trim()
  let created: { id: string }

  try {
    let data: CvDocument | null = null
    let sourceText: string
    let sourceName: string | null = null

    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_UPLOAD) return { error: "File is larger than 10 MB" }
      sourceName = file.name
      const source = await extractSource(file)
      sourceText = source.text
      if (source.kind === "json") {
        data = importJson(source.value)
        if (!data) {
          return {
            error: "JSON is neither a cv-studio export nor JSON Resume",
          }
        }
      }
    } else if (pasted) {
      sourceText = pasted
    } else {
      return { error: "Choose a file or paste the CV text" }
    }

    if (!data) {
      if (sourceText.length < 40) {
        return {
          error:
            "Almost no text was found. A scanned PDF has no text layer: paste the text instead.",
        }
      }
      if (!isLlmConfigured()) {
        return {
          error:
            "Parsing needs an LLM: set OPENAI_API_KEY (or LLM_PROVIDER=anthropic + ANTHROPIC_API_KEY) in .env",
        }
      }
      data = (await parseCvWithLlm(sourceText)).cv
    }

    const title =
      String(formData.get("title") ?? "").trim() ||
      data.basics.headline.trim() ||
      data.experience[0]?.role.trim() ||
      data.basics.name.trim() ||
      "Imported CV"
    created = await repo.createCv({
      title,
      data,
      sourceName,
      sourceText,
    })
  } catch (error) {
    console.error("CV import failed", error)
    return { error: errorMessage(error) }
  }
  revalidatePath("/")
  redirect(`/cv/${created.id}`)
}

/** Re-runs the LLM parser on the stored source text, replacing the content */
export async function reparseCv(
  id: string,
): Promise<{ ok: true; data: CvDocument } | { ok: false; error: string }> {
  try {
    const row = await repo.getCv(id)
    if (!row?.sourceText) return { ok: false, error: "No source text stored" }
    const { cv } = await parseCvWithLlm(row.sourceText)
    await repo.updateCv(id, { data: cv })
    return { ok: true, data: cv }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

const saveSchema = z.object({
  id: z.string().min(1),
  data: cvDocumentSchema.optional(),
  design: designSchema.optional(),
})

/** Autosave from the editor */
export async function saveCv(input: {
  id: string
  data?: CvDocument
  design?: CvDesign
}): Promise<ActionResult & { savedAt?: number }> {
  const parsed = saveSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: z.prettifyError(parsed.error) }
  }
  const { id, data, design } = parsed.data
  const row = await repo.updateCv(id, { data, design })
  if (!row) return { ok: false, error: "CV not found" }
  return { ok: true, savedAt: row.updatedAt.getTime() }
}

const metaSchema = z.object({
  title: z.string().trim().min(1).max(200),
  note: z.string().max(2000),
})

export async function updateCvMeta(
  id: string,
  input: z.input<typeof metaSchema>,
): Promise<ActionResult> {
  const parsed = metaSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: z.prettifyError(parsed.error) }
  }
  await repo.updateCv(id, parsed.data)
  revalidatePath("/")
  refresh()
  return { ok: true }
}

export async function duplicateCv(id: string) {
  const copy = await repo.duplicateCv(id)
  if (!copy) throw new Error("CV not found")
  // The dashboard lists every CV: drop its cached render before leaving
  revalidatePath("/")
  redirect(`/cv/${copy.id}`)
}

const tailorSchema = z.object({
  title: z.string().trim().min(1).max(200),
  target: z.string().trim().min(1, "Say which job this CV is for").max(2000),
})

/** New CV tailored for a job, copied from `id`; opens it in the editor */
export async function tailorCv(
  id: string,
  input: z.input<typeof tailorSchema>,
): Promise<ActionResult> {
  const parsed = tailorSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: z.prettifyError(parsed.error) }
  }
  const copy = await repo.tailorCv(id, parsed.data)
  if (!copy) return { ok: false, error: "CV not found" }
  // The dashboard lists every CV: drop its cached render before leaving
  revalidatePath("/")
  redirect(`/cv/${copy.id}`)
}

export async function deleteCv(id: string, redirectHome = false) {
  await repo.deleteCv(id)
  revalidatePath("/")
  if (redirectHome) redirect("/")
}
