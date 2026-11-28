import "server-only"

import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"

import { env } from "@env"
import { createClient } from "@libsql/client"
import { drizzle } from "drizzle-orm/libsql"
import { migrate } from "drizzle-orm/libsql/migrator"

import * as schema from "./schema"

function createDb() {
  const url = env.DATABASE_URL
  if (url.startsWith("file:")) {
    mkdirSync(dirname(url.slice("file:".length)), { recursive: true })
  }
  const client = createClient({ url })
  return drizzle(client, { schema })
}

type Db = ReturnType<typeof createDb>

// One client per process; survives dev HMR
const globalForDb = globalThis as unknown as {
  cvStudioDb?: Promise<Db>
}

async function init(): Promise<Db> {
  const db = createDb()
  await db.run("PRAGMA foreign_keys = ON")
  await db.run("PRAGMA journal_mode = WAL")
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") })
  return db
}

export function getDb(): Promise<Db> {
  globalForDb.cvStudioDb ??= init()
  return globalForDb.cvStudioDb
}
