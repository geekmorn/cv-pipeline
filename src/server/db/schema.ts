import { sql } from "drizzle-orm"
import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core"

import type { CvDesign, CvDocument } from "@/domain/cv"

export const CV_KINDS = ["master", "variant"] as const
export type CvKind = (typeof CV_KINDS)[number]

export const cvs = sqliteTable(
  "cvs",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    /** master = a base CV (made from scratch or imported); variant = derived from another CV */
    kind: text("kind", { enum: CV_KINDS }).notNull().default("master"),
    /** The CV this one was copied from; kept as a reference only */
    parentId: text("parent_id").references((): AnySQLiteColumn => cvs.id, {
      onDelete: "set null",
    }),
    /** Free-form note, e.g. the job a variant targets */
    note: text("note").notNull().default(""),
    data: text("data", { mode: "json" }).$type<CvDocument>().notNull(),
    design: text("design", { mode: "json" }).$type<CvDesign>().notNull(),
    /** Imported CVs: original file name and extracted text, to re-parse later */
    sourceName: text("source_name"),
    sourceText: text("source_text"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index("cvs_parent_idx").on(table.parentId),
    index("cvs_updated_idx").on(table.updatedAt),
  ],
)

export type CvRow = typeof cvs.$inferSelect
export type NewCvRow = typeof cvs.$inferInsert
