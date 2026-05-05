import { z } from 'zod'
import { CefrLevelSchema, SkillTrackSchema, IdSchema, IsoDatetimeSchema } from './common.js'

export const ProfileSchema = z.object({
  id: IdSchema,
  displayName: z.string().min(1).max(100),
  nativeLanguage: z.literal('ru'),
  targetLanguage: z.literal('en'),
  currentLevel: CefrLevelSchema,
  skillLevels: z.record(SkillTrackSchema, CefrLevelSchema),
  skillScores: z.record(SkillTrackSchema, z.number().min(0).max(100)),
  dailyGoalMinutes: z.number().int().positive(),
  createdAt: IsoDatetimeSchema,
  updatedAt: IsoDatetimeSchema,
})

export type Profile = z.infer<typeof ProfileSchema>
