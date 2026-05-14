import { z } from 'zod'
import {
  CefrLevelSchema,
  SkillTrackSchema,
  IdSchema,
  IsoDatetimeSchema,
  ContextDomainSchema,
} from './common.js'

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

export const MasteryStateSchema = z.object({
  mastery: z.number().min(0).max(1).default(0),
  confidence: z.number().min(0).max(1).default(0),
  instability: z.number().min(0).max(1).default(1),
  lastUpdatedAt: IsoDatetimeSchema.nullable().default(null),
})

export const ErrorBurdenSchema = z.object({
  count: z.number().int().min(0).default(0),
  recentCount: z.number().int().min(0).default(0),
  severityWeight: z.number().min(0).default(0),
  lastSeenAt: IsoDatetimeSchema.nullable().default(null),
})

export const InputToleranceSchema = z.object({
  lexicalDensity: z.number().min(0).max(1).default(0),
  speechRateWpm: z.number().int().min(0).default(0),
  discourseComplexity: z.number().min(0).max(1).default(0),
  syntacticComplexity: z.number().min(0).max(1).default(0),
})

export const ContextExposureSchema = z.object({
  exposures: z.number().int().min(0).default(0),
  lastSeenAt: IsoDatetimeSchema.nullable().default(null),
})

export const AdaptiveProgressStateSchema = z.object({
  conceptMastery: z.record(z.string(), MasteryStateSchema).default({}),
  competencyMastery: z.record(z.string(), MasteryStateSchema).default({}),
  errorBurden: z.record(z.string(), ErrorBurdenSchema).default({}),
  inputComplexityTolerance: z.record(SkillTrackSchema, InputToleranceSchema).default({
    grammar: { lexicalDensity: 0.15, speechRateWpm: 0, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
    vocabulary: { lexicalDensity: 0.15, speechRateWpm: 0, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
    listening: { lexicalDensity: 0.15, speechRateWpm: 90, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
    speaking: { lexicalDensity: 0.15, speechRateWpm: 90, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
    writing: { lexicalDensity: 0.15, speechRateWpm: 0, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
  }),
  contextExposure: z.record(ContextDomainSchema, ContextExposureSchema).default({
    travel: { exposures: 0, lastSeenAt: null },
    work: { exposures: 0, lastSeenAt: null },
    meetings: { exposures: 0, lastSeenAt: null },
    programming: { exposures: 0, lastSeenAt: null },
    presentations: { exposures: 0, lastSeenAt: null },
    'social-life': { exposures: 0, lastSeenAt: null },
    education: { exposures: 0, lastSeenAt: null },
    media: { exposures: 0, lastSeenAt: null },
    'problem-solving': { exposures: 0, lastSeenAt: null },
    'daily-life': { exposures: 0, lastSeenAt: null },
  }),
})
  .default(() => ({
    conceptMastery: {},
    competencyMastery: {},
    errorBurden: {},
    inputComplexityTolerance: {
      grammar: { lexicalDensity: 0.15, speechRateWpm: 0, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
      vocabulary: { lexicalDensity: 0.15, speechRateWpm: 0, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
      listening: { lexicalDensity: 0.15, speechRateWpm: 90, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
      speaking: { lexicalDensity: 0.15, speechRateWpm: 90, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
      writing: { lexicalDensity: 0.15, speechRateWpm: 0, discourseComplexity: 0.1, syntacticComplexity: 0.1 },
    },
    contextExposure: {
      travel: { exposures: 0, lastSeenAt: null },
      work: { exposures: 0, lastSeenAt: null },
      meetings: { exposures: 0, lastSeenAt: null },
      programming: { exposures: 0, lastSeenAt: null },
      presentations: { exposures: 0, lastSeenAt: null },
      'social-life': { exposures: 0, lastSeenAt: null },
      education: { exposures: 0, lastSeenAt: null },
      media: { exposures: 0, lastSeenAt: null },
      'problem-solving': { exposures: 0, lastSeenAt: null },
      'daily-life': { exposures: 0, lastSeenAt: null },
    },
  }))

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
  adaptiveState: AdaptiveProgressStateSchema,
})

export type ScoreEvent = z.infer<typeof ScoreEventSchema>
export type StudySession = z.infer<typeof StudySessionSchema>
export type Mistake = z.infer<typeof MistakeSchema>
export type MasteryState = z.infer<typeof MasteryStateSchema>
export type ErrorBurden = z.infer<typeof ErrorBurdenSchema>
export type InputTolerance = z.infer<typeof InputToleranceSchema>
export type ContextExposure = z.infer<typeof ContextExposureSchema>
export type AdaptiveProgressState = z.infer<typeof AdaptiveProgressStateSchema>
export type Progress = z.infer<typeof ProgressSchema>
