import { z } from 'zod'
import {
  SkillTrackSchema,
  ContextDomainSchema,
  CognitiveOperationSchema,
} from '../schemas/common.js'

// A single task in the daily plan
export const PlanTaskSchema = z.object({
  id: z.string(),
  type: z.enum(['review', 'lesson', 'output', 'practice', 'watch', 'read']),
  description: z.string(),
  track: SkillTrackSchema.optional(),
  lessonId: z.string().optional(),
  resourceId: z.string().optional(),
  estimatedMinutes: z.number().int().positive(),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
  conceptIds: z.array(z.string()).optional(),
  competencyId: z.string().optional(),
  contextDomain: ContextDomainSchema.optional(),
  cognitiveOperation: CognitiveOperationSchema.optional(),
  difficulty: z.number().int().min(1).max(10).optional(),
  reason: z.string().optional(),
})

// The full daily plan
export const DailyPlanSchema = z.object({
  date: z.string(),  // ISO date string YYYY-MM-DD
  generated: z.string(),  // ISO datetime string
  tasks: z.array(PlanTaskSchema),
  estimatedMinutes: z.number().int().positive(),
})

export type PlanTask = z.infer<typeof PlanTaskSchema>
export type DailyPlan = z.infer<typeof DailyPlanSchema>

export const DifficultyRecordSchema = z.object({
  conceptId: z.string(),
  difficulty: z.number().int().min(1).max(10),
  successRate: z.number().min(0).max(1),
  attempts: z.number().int().min(0),
  avgResponseTimeMs: z.number().int().min(0).optional(),
  lastSeenAt: z.string().datetime().nullable(),
})

export const DifficultyRecordArraySchema = z.array(DifficultyRecordSchema)

export type DifficultyRecord = z.infer<typeof DifficultyRecordSchema>

export const PlannerConfigSchema = z.object({
  interleavingEnabled: z.boolean().default(true),
  fatigueTrackLimit: z.number().int().min(1).max(5).default(2),
  fatigueConceptLimit: z.number().int().min(1).max(5).default(2),
  reviewRatioMin: z.number().min(0).max(1).default(0.2),
  reviewRatioMax: z.number().min(0).max(1).default(0.4),
  challengeZoneOffset: z.number().int().min(0).max(5).default(2),
  minMasteryForLesson: z.number().min(0).max(1).default(0.3),
})

export type PlannerConfig = z.infer<typeof PlannerConfigSchema>
