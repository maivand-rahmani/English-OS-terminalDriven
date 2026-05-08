import { z } from 'zod'
import { SkillTrackSchema } from '../schemas/common.js'

// A single task in the daily plan
export const PlanTaskSchema = z.object({
  id: z.string(),
  type: z.enum(['review', 'lesson', 'output', 'practice']),
  description: z.string(),
  track: SkillTrackSchema.optional(),
  lessonId: z.string().optional(),
  estimatedMinutes: z.number().int().positive(),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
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