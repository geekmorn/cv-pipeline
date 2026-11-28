import { sql } from "drizzle-orm"
import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core"

import type { CvDesign, CvDocument } from "@/domain/cv"

export const cvs = sqliteTable(
  "cvs",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    /**
     * Set = a CV tailored for a job, made from this base CV (always a base,
     * never another tailored CV). Content is a copy; nothing is synced.
     */
    parentId: text("parent_id").references((): AnySQLiteColumn => cvs.id, {
      onDelete: "set null",
    }),
    /** Tailored CVs: the job / company it targets. Base CVs: a free note */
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
