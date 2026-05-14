import { z } from 'zod'

// CEFR levels from A2 to C2
export const CefrLevelSchema = z.enum(['A2', 'B1', 'B2', 'C1', 'C2'])
export type CefrLevel = z.infer<typeof CefrLevelSchema>

// Five skill tracks
export const SkillTrackSchema = z.enum(['grammar', 'vocabulary', 'listening', 'speaking', 'writing'])
export type SkillTrack = z.infer<typeof SkillTrackSchema>

// Cross-cutting adaptive curriculum layers
export const CognitiveOperationSchema = z.enum([
  'inference',
  'comparison',
  'explanation',
  'abstraction',
  'evaluation',
  'summarization',
  'persuasion',
  'negotiation',
  'clarification',
  'narration',
])
export type CognitiveOperation = z.infer<typeof CognitiveOperationSchema>

export const ContextDomainSchema = z.enum([
  'travel',
  'work',
  'meetings',
  'programming',
  'presentations',
  'social-life',
  'education',
  'media',
  'problem-solving',
  'daily-life',
])
export type ContextDomain = z.infer<typeof ContextDomainSchema>

// ISO datetime string validator
export const IsoDatetimeSchema = z.string().datetime()

// nanoid-based ID
export const IdSchema = z.string().min(1)
