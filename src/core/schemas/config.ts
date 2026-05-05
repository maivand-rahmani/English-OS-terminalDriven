import { z } from 'zod'

export const AiConfigSchema = z.object({
  enabled: z.boolean().default(true),
  baseUrl: z.string().default('https://opencode.ai/zen/go/v1'),
  model: z.string().default('deepseek-v4-flash'),
})

export const ConfigSchema = z.object({
  dailyGoalMinutes: z.number().int().min(10).max(480).default(120),
  uiLanguage: z.string().default('en-ru-hints'),
  ai: AiConfigSchema.default(AiConfigSchema.parse({})),
  dataDir: z.string().default('~/.english-os'),
})

export type AiConfig = z.infer<typeof AiConfigSchema>
export type Config = z.infer<typeof ConfigSchema>
