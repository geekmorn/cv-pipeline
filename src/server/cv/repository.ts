import "server-only"

import { desc, eq } from "drizzle-orm"

import {
  type CvDesign,
  type CvDocument,
  cvDocumentSchema,
  DEFAULT_DESIGN,
  designSchema,
  newId,
} from "@/domain/cv"
import { getDb } from "@/server/db/client"
import { type CvRow, cvs } from "@/server/db/schema"

export type CvSummary = Pick<
  CvRow,
  "id" | "title" | "parentId" | "note" | "sourceName" | "updatedAt"
> & {
  data: CvDocument
  design: CvDesign
}

/** Stored JSON is re-parsed so older rows pick up new schema defaults */
function hydrate(row: CvRow): CvRow {
  return {
    ...row,
    data: cvDocumentSchema.parse(row.data),
    design: designSchema.parse(row.design),
  }
}

export async function listCvs(): Promise<CvSummary[]> {
  const db = await getDb()
  const rows = await db.select().from(cvs).orderBy(desc(cvs.updatedAt))
  return rows.map(hydrate).map((row) => ({
    id: row.id,
    title: row.title,
    parentId: row.parentId,
    note: row.note,
    sourceName: row.sourceName,
    updatedAt: row.updatedAt,
    data: row.data,
    design: row.design,
  }))
}

export async function getCv(id: string): Promise<CvRow | undefined> {
  const db = await getDb()
  const row = await db.query.cvs.findFirst({ where: eq(cvs.id, id) })
  return row && hydrate(row)
}

export async function createCv(input: {
  title: string
  data: CvDocument
  design?: CvDesign
  parentId?: string | null
  note?: string
  sourceName?: string | null
  sourceText?: string | null
}): Promise<CvRow> {
  const db = await getDb()
  const [row] = await db
    .insert(cvs)
    .values({
      id: newId(),
      title: input.title,
      parentId: input.parentId ?? null,
      note: input.note ?? "",
      data: cvDocumentSchema.parse(input.data),
      design: designSchema.parse(input.design ?? DEFAULT_DESIGN),
      sourceName: input.sourceName ?? null,
      sourceText: input.sourceText ?? null,
    })
    .returning()
  if (!row) throw new Error("Insert returned no row")
  return row
}

export async function updateCv(
  id: string,
  patch: Partial<Pick<CvRow, "title" | "note" | "data" | "design">>,
): Promise<CvRow | undefined> {
  const db = await getDb()
  const values = {
    ...patch,
    ...(patch.data && { data: cvDocumentSchema.parse(patch.data) }),
    ...(patch.design && { design: designSchema.parse(patch.design) }),
    updatedAt: new Date(),
  }
  const [row] = await db
    .update(cvs)
    .set(values)
    .where(eq(cvs.id, id))
    .returning()
  return row
}

/** A copy at the same level: a base stays a base, a tailored CV keeps its base */
export async function duplicateCv(id: string): Promise<CvRow | undefined> {
  const source = await getCv(id)
  if (!source) return undefined
  return createCv({
    title: `${source.title} (copy)`,
    data: structuredClone(source.data),
    design: structuredClone(source.design),
    parentId: source.parentId,
    note: source.note,
  })
}

/**
 * A copy of `id` tailored for a job. It hangs off the base CV even when made
 * from another tailored CV, so tailored CVs are always one level deep.
 */
export async function tailorCv(
  id: string,
  input: { title: string; target: string },
): Promise<CvRow | undefined> {
  const source = await getCv(id)
  if (!source) return undefined
  return createCv({
    title: input.title,
    data: structuredClone(source.data),
    design: structuredClone(source.design),
    parentId: source.parentId ?? source.id,
    note: input.target,
  })
}

export async function deleteCv(id: string): Promise<void> {
  const db = await getDb()
  await db.delete(cvs).where(eq(cvs.id, id))
}
