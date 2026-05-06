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
  }
}
