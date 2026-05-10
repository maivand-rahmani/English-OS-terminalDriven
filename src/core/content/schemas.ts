import { z } from 'zod'
import { CefrLevelSchema, SkillTrackSchema } from '../schemas/common.js'

// ── Resource types ──

export const ResourceTypeSchema = z.enum([
  'youtube', 'article', 'podcast', 'audio', 'transcript', 'dialogue', 'pronunciation-sample',
])
export type ResourceType = z.infer<typeof ResourceTypeSchema>

// An external learning resource (video, article, audio, etc.)
export const ResourceSchema = z.object({
  id: z.string(),
  type: ResourceTypeSchema,
  title: z.string(),
  url: z.string().optional(),
  transcript: z.string().optional(),
  level: CefrLevelSchema,
  concepts: z.array(z.string()).default([]),
  duration: z.number().int().positive().optional(),
  source: z.string().optional(),
  description: z.string().optional(),
}).describe('An external learning resource (video, article, audio, etc.)')

export type Resource = z.infer<typeof ResourceSchema>

export const CommonMistakeSchema = z.object({
  pattern: z.string(),
  correction: z.string(),
  explanation: z.string().optional(),
}).describe('A common mistake pattern with correction')

export type CommonMistake = z.infer<typeof CommonMistakeSchema>

// A single exercise item within a lesson
export const ExerciseSchema = z.object({
  id: z.string(),
  type: z.enum(['multiple-choice', 'fill-blank', 'rewrite', 'translate', 'free-answer', 'shadowing', 'monologue', 'writing']),
  prompt: z.string(),
  answer: z.union([z.string(), z.array(z.string())]).optional(),
  explanation: z.string().optional(),
  skillWeights: z.record(z.string(), z.number()).optional(),
  difficulty: z.number().int().min(1).max(10).optional(),
}).describe('A single exercise item within a lesson')

export type Exercise = z.infer<typeof ExerciseSchema>

// A production (output-focused) task for speaking or writing
export const ProductionTaskSchema = z.object({
  id: z.string(),
  mode: z.enum(['speaking', 'writing']),
  prompt: z.string(),
  minWords: z.number().int().positive().optional(),
  minSeconds: z.number().int().positive().optional(),
  feedbackRubric: z.array(z.string()),
}).describe('A production (output-focused) task for speaking or writing')

export type ProductionTask = z.infer<typeof ProductionTaskSchema>

// A lesson combining explanation, examples, checklist, exercises, and optional production task
export const LessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  level: CefrLevelSchema,
  track: SkillTrackSchema,
  estimatedMinutes: z.number().int().positive(),
  tags: z.array(z.string()),
  concepts: z.array(z.string()).default([]),
  resources: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()),
  explanation: z.object({ english: z.string(), russianHint: z.string().optional() }),
  examples: z.array(z.object({ english: z.string(), note: z.string().optional() })),
  checklist: z.array(z.object({ id: z.string(), label: z.string(), required: z.boolean() })),
  exercises: z.array(ExerciseSchema),
  productionTask: ProductionTaskSchema.optional(),
  commonMistakes: z.array(CommonMistakeSchema).optional(),
}).describe('A lesson combining explanation, examples, checklist, exercises, and optional production task')

export type Lesson = z.infer<typeof LessonSchema>

// A full content-pack manifest describing a downloadable curriculum package
export const ContentPackManifestSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string(),
  author: z.string().optional(),
  license: z.string().optional(),
  levels: z.array(CefrLevelSchema),
  tracks: z.array(SkillTrackSchema),
  lessonCount: z.number().int().min(0),
  resourceCount: z.number().int().min(0).optional(),
  minAppVersion: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
}).describe('A full content-pack manifest describing a downloadable curriculum package')

export type ContentPackManifest = z.infer<typeof ContentPackManifestSchema>
