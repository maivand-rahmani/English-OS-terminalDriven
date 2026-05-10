import { z } from 'zod'
import { CefrLevelSchema, SkillTrackSchema } from '../schemas/common.js'

// ── DailySnapshot ──

export const ConceptStateSchema = z.object({
  conceptId: z.string(),
  mastery: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  retention: z.number().min(0).max(1),
  practiceCount: z.number().int().min(0),
  sm2Ef: z.number().min(1.3).optional(),
  sm2Repetitions: z.number().int().min(0).optional(),
})

export type ConceptState = z.infer<typeof ConceptStateSchema>

export const DailySnapshotSchema = z.object({
  date: z.string(),    // YYYY-MM-DD
  skillScores: z.record(SkillTrackSchema, z.number().min(0).max(100)),
  overallLevel: CefrLevelSchema,
  studyMinutes: z.number().int().min(0),
  outputDone: z.boolean(),
  conceptsPracticed: z.number().int().min(0),
  conceptsMastered: z.number().int().min(0),
  conceptsAtRisk: z.number().int().min(0),
  mistakeCount: z.number().int().min(0),
  unresolvedMistakes: z.number().int().min(0),
  streakDay: z.number().int().min(0),
  conceptStates: z.array(ConceptStateSchema),
})

export type DailySnapshot = z.infer<typeof DailySnapshotSchema>

// ── WeeklyAggregate ──

export const WeeklyAggregateSchema = z.object({
  weekStart: z.string(),   // YYYY-MM-DD (Monday)
  weekEnd: z.string(),     // YYYY-MM-DD (Sunday)
  totalStudyMinutes: z.number().int().min(0),
  outputDays: z.number().int().min(0).max(7),
  activeDays: z.number().int().min(0).max(7),
  skillsDelta: z.record(SkillTrackSchema, z.number()),
  conceptsLearned: z.number().int().min(0),
  conceptsForgotten: z.number().int().min(0),
  topWeakConcepts: z.array(z.string()),
  averageMastery: z.number().min(0).max(1),
})

export type WeeklyAggregate = z.infer<typeof WeeklyAggregateSchema>

// ── Trend ──

export const TrendSchema = z.object({
  metric: z.string(),
  direction: z.enum(['improving', 'declining', 'plateau', 'volatile']),
  slope: z.number(),
  mean: z.number(),
  stdDev: z.number(),
  windowDays: z.number().int().min(3),
})

export type Trend = z.infer<typeof TrendSchema>
