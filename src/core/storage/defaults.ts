import { nanoid } from 'nanoid'
import type { Config } from '../schemas/config.js'
import type { Profile } from '../schemas/profile.js'
import type { Progress } from '../schemas/progress.js'

export function defaultConfig(): Config {
  return {
    dailyGoalMinutes: 120,
    uiLanguage: 'en-ru-hints',
    ai: {
      enabled: true,
      baseUrl: 'https://opencode.ai/zen/go/v1',
      model: 'deepseek-v4-flash',
    },
    dataDir: '~/.english-os',
  }
}

export function defaultProfile(displayName: string): Profile {
  const now = new Date().toISOString()
  return {
    id: nanoid(),
    displayName,
    nativeLanguage: 'ru',
    targetLanguage: 'en',
    currentLevel: 'A2',
    skillLevels: {
      grammar: 'A2',
      vocabulary: 'A2',
      listening: 'A2',
      speaking: 'A2',
      writing: 'A2',
    },
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    dailyGoalMinutes: 120,
    createdAt: now,
    updatedAt: now,
  }
}

export function defaultProgress(): Progress {
  return {
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    completedTopics: [],
    lessonChecklistState: {},
    scoreEvents: [],
    adaptiveState: {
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
    },
  }
}
