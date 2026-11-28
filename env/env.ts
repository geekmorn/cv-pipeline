import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

export const env = createEnv({
  shared: {
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
  },
  server: {
    /** libSQL URL of the SQLite database */
    DATABASE_URL: z.string().default("file:./data/cv-studio.db"),
    /** Provider that parses uploaded CVs into structured data */
    LLM_PROVIDER: z.enum(["openai", "anthropic"]).default("openai"),
    /** Model id; empty → provider default (see src/server/llm/model.ts) */
    LLM_MODEL: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    ANTHROPIC_API_KEY: z.string().optional(),
    /** Chromium for PDF export; empty → Playwright's own install */
    CHROMIUM_EXECUTABLE_PATH: z.string().optional(),
  },
  client: {},
  experimental__runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
  },
  emptyStringAsUndefined: true,
  isServer: typeof window === "undefined",
  skipValidation:
    !!process.env.CI ||
    !!process.env.SKIP_ENV_VALIDATION ||
    process.env.npm_lifecycle_event === "lint",
})
