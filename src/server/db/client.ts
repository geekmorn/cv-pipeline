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

// One client per process; survives dev HMR. Keyed by the schema module, so an
// edit to schema.ts (re-evaluated by HMR) re-creates the client with the new
// schema and runs any new migration instead of querying dropped columns.
const globalForDb = globalThis as unknown as {
  cvStudioDbEntry?: { schema: typeof schema; db: Promise<Db> }
}

async function init(): Promise<Db> {
  const db = createDb()
  await db.run("PRAGMA foreign_keys = ON")
  await db.run("PRAGMA journal_mode = WAL")
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") })
  return db
}

export function getDb(): Promise<Db> {
  const cached = globalForDb.cvStudioDbEntry
  if (cached?.schema === schema) return cached.db
  void cached?.db.then((stale) => stale.$client.close()).catch(() => {})
  const db = init()
  globalForDb.cvStudioDbEntry = { schema, db }
  return db
}
