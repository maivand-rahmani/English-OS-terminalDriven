import { z } from 'zod'

// Result of a single review session
export const ReviewResultSchema = z.object({
  id: z.string(),
  date: z.string(),  // ISO datetime
  resolvedMistakeIds: z.array(z.string()),
  failedMistakeIds: z.array(z.string()),
  notes: z.string().optional(),
})

// Weekly review summary
export const WeeklyReviewSummarySchema = z.object({
  weekStart: z.string(),  // ISO date YYYY-MM-DD
  outputDays: z.number().int().min(0),
  speakingMinutes: z.number().int().min(0),
  writingWords: z.number().int().min(0),
  weakSkills: z.array(z.string()),
  topPatterns: z.array(z.object({
    pattern: z.string(),
    count: z.number().int().positive(),
  })),
  recommendations: z.array(z.string()),
})

export type ReviewResult = z.infer<typeof ReviewResultSchema>
export type WeeklyReviewSummary = z.infer<typeof WeeklyReviewSummarySchema>