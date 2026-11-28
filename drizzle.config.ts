import { defineConfig } from "drizzle-kit"

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    // eslint-disable-next-line no-restricted-properties
    url: process.env.DATABASE_URL ?? "file:./data/cv-studio.db",
  },
})
