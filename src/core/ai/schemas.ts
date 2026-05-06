import { z } from 'zod'

export const SpeakingFeedbackSchema = z.object({
  fluency: z.number().min(0).max(100),
  grammar: z.number().min(0).max(100),
  vocabulary: z.number().min(0).max(100),
  clarity: z.number().min(0).max(100),
  strongPoint: z.string(),
  corrections: z.array(z.object({
    original: z.string(),
    corrected: z.string(),
    explanation: z.string(),
  })),
  mistakePatterns: z.array(z.string()),
  nextDrill: z.string(),
})

export type SpeakingFeedback = z.infer<typeof SpeakingFeedbackSchema>

export const WritingFeedbackSchema = z.object({
  correctedVersion: z.string(),
  mainIssues: z.array(z.string()),
  vocabularyUpgrades: z.array(z.string()),
  cefrEstimate: z.string(),
  nextTask: z.string(),
})

export type WritingFeedback = z.infer<typeof WritingFeedbackSchema>
