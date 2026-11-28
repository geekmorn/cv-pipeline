import "server-only"

import { createAnthropic } from "@ai-sdk/anthropic"
import { createOpenAI } from "@ai-sdk/openai"
import { env } from "@env"
import type { LanguageModel } from "ai"

const DEFAULT_MODELS = {
  openai: "gpt-5.6-luna",
  anthropic: "claude-sonnet-5-5",
} as const

export class LlmNotConfiguredError extends Error {
  constructor(provider: string, key: string) {
    super(`LLM is not configured: set ${key} for LLM_PROVIDER=${provider}`)
    this.name = "LlmNotConfiguredError"
  }
}

export function isLlmConfigured(): boolean {
  return env.LLM_PROVIDER === "openai"
    ? !!env.OPENAI_API_KEY
    : !!env.ANTHROPIC_API_KEY
}

export function getModel(): { model: LanguageModel; id: string } {
  const provider = env.LLM_PROVIDER
  const id = env.LLM_MODEL ?? DEFAULT_MODELS[provider]
  if (provider === "openai") {
    if (!env.OPENAI_API_KEY) {
      throw new LlmNotConfiguredError(provider, "OPENAI_API_KEY")
    }
    return { model: createOpenAI({ apiKey: env.OPENAI_API_KEY })(id), id }
  }
  if (!env.ANTHROPIC_API_KEY) {
    throw new LlmNotConfiguredError(provider, "ANTHROPIC_API_KEY")
  }
  return { model: createAnthropic({ apiKey: env.ANTHROPIC_API_KEY })(id), id }
}
