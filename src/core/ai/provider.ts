import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LanguageModel } from 'ai'

export function createEnglishModel(): LanguageModel | null {
  const apiKey = process.env.ENGLISH_OS_API_KEY
  const baseURL = process.env.ENGLISH_OS_AI_BASE_URL ?? 'https://opencode.ai/zen/go/v1'
  const modelId = process.env.ENGLISH_OS_AI_MODEL ?? 'deepseek-v4-flash'

  if (!apiKey) return null

  const provider = createOpenAICompatible({
    name: 'english-os',
    apiKey,
    baseURL,
  })

  return provider(modelId)
}

export function getModelConfig(): { configured: boolean; baseUrl: string; model: string } {
  return {
    configured: !!process.env.ENGLISH_OS_API_KEY,
    baseUrl: process.env.ENGLISH_OS_AI_BASE_URL ?? 'https://opencode.ai/zen/go/v1',
    model: process.env.ENGLISH_OS_AI_MODEL ?? 'deepseek-v4-flash',
  }
}

export function isAiConfigured(): boolean {
  return !!process.env.ENGLISH_OS_API_KEY
}

export function isAiAvailable(configAiEnabled: boolean | undefined): boolean {
  if (!process.env.ENGLISH_OS_API_KEY) return false
  if (configAiEnabled === false) return false
  return true
}
