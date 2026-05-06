import { z } from 'zod'
import { CefrLevelSchema, SkillTrackSchema, IdSchema, IsoDatetimeSchema } from './common.js'

// A single score change event
export const ScoreEventSchema = z.object({
  id: IdSchema,
  date: IsoDatetimeSchema,
  skill: SkillTrackSchema,
  delta: z.number(),
  reason: z.string(),
  source: z.enum(['lesson', 'practice', 'speaking', 'writing', 'review', 'manual-log']),
})

// A study session log
export const StudySessionSchema = z.object({
  id: IdSchema,
  date: IsoDatetimeSchema,
  durationMinutes: z.number().int().positive(),
  tracks: z.array(SkillTrackSchema),
  lessonIds: z.array(z.string()),
  speakingMinutes: z.number().int().min(0).default(0),
  writingWords: z.number().int().min(0).default(0),
  mistakesCount: z.number().int().min(0).default(0),
  outputDone: z.boolean().default(false),
  notes: z.string().optional(),
  createdAt: IsoDatetimeSchema,
})

// A tracked mistake
export const MistakeSchema = z.object({
  id: IdSchema,
  date: IsoDatetimeSchema,
  track: SkillTrackSchema,
  level: CefrLevelSchema,
  topicId: z.string().optional(),
  original: z.string(),
  correction: z.string(),
  explanation: z.string(),
  patternTags: z.array(z.string()).default([]),
  severity: z.enum(['low', 'medium', 'high']),
  resolved: z.boolean().default(false),
})

// Aggregate progress
export const ProgressSchema = z.object({
  skillScores: z.record(SkillTrackSchema, z.number().min(0).max(100)).default({
    grammar: 10,
    vocabulary: 10,
    listening: 5,
    speaking: 5,
    writing: 5,
  }),
  completedTopics: z.array(z.string()).default([]),
  lessonChecklistState: z.record(z.string(), z.array(z.string())).default({}),
  scoreEvents: z.array(ScoreEventSchema).default([]),
})

export type ScoreEvent = z.infer<typeof ScoreEventSchema>
export type StudySession = z.infer<typeof StudySessionSchema>
export type Mistake = z.infer<typeof MistakeSchema>
export type Progress = z.infer<typeof ProgressSchema>
