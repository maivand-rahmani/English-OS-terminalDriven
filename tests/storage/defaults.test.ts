import { describe, it, expect } from 'vitest'
import { defaultConfig, defaultProfile, defaultProgress } from '../../src/core/storage/defaults.js'
import { ConfigSchema } from '../../src/core/schemas/config.js'
import { ProfileSchema } from '../../src/core/schemas/profile.js'
import { ProgressSchema } from '../../src/core/schemas/progress.js'

describe('defaultConfig', () => {
  it('passes ConfigSchema.parse', () => {
    const config = defaultConfig()
    expect(() => ConfigSchema.parse(config)).not.toThrow()
  })

  it('has dailyGoalMinutes=120', () => {
    expect(defaultConfig().dailyGoalMinutes).toBe(120)
  })

  it('has ai.enabled=true', () => {
    const config = defaultConfig()
    expect(config.ai.enabled).toBe(true)
    expect(config.ai.baseUrl).toBe('https://opencode.ai/zen/go/v1')
    expect(config.ai.model).toBe('deepseek-v4-flash')
  })

  it('has default uiLanguage and dataDir', () => {
    const config = defaultConfig()
    expect(config.uiLanguage).toBe('en-ru-hints')
    expect(config.dataDir).toBe('~/.english-os')
  })
})

describe('defaultProfile', () => {
  it('passes ProfileSchema.parse', () => {
    const profile = defaultProfile('test')
    expect(() => ProfileSchema.parse(profile)).not.toThrow()
  })

  it('generates unique nanoid for each call', () => {
    const id1 = defaultProfile('test').id
    const id2 = defaultProfile('test').id
    expect(id1).not.toBe(id2)
  })

  it('has A2 current level', () => {
    expect(defaultProfile('test').currentLevel).toBe('A2')
  })

  it('has all skill levels at A2', () => {
    const profile = defaultProfile('test')
    expect(profile.skillLevels).toEqual({
      grammar: 'A2',
      vocabulary: 'A2',
      listening: 'A2',
      speaking: 'A2',
      writing: 'A2',
    })
  })

  it('has conservative scores (grammar:10, vocabulary:10, listening:5, speaking:5, writing:5)', () => {
    const profile = defaultProfile('test')
    expect(profile.skillScores).toEqual({
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    })
  })

  it('has dailyGoalMinutes=120 and nativeLanguage=ru targetLanguage=en', () => {
    const profile = defaultProfile('test')
    expect(profile.dailyGoalMinutes).toBe(120)
    expect(profile.nativeLanguage).toBe('ru')
    expect(profile.targetLanguage).toBe('en')
    expect(profile.displayName).toBe('test')
  })

  it('has valid createdAt and updatedAt timestamps', () => {
    const profile = defaultProfile('test')
    expect(() => new Date(profile.createdAt)).not.toThrow()
    expect(() => new Date(profile.updatedAt)).not.toThrow()
  })
})

describe('defaultProgress', () => {
  it('passes ProgressSchema.parse', () => {
    const progress = defaultProgress()
    expect(() => ProgressSchema.parse(progress)).not.toThrow()
  })

  it('has empty completedTopics', () => {
    expect(defaultProgress().completedTopics).toEqual([])
  })

  it('has empty scoreEvents', () => {
    expect(defaultProgress().scoreEvents).toEqual([])
  })

  it('has correct initial scores', () => {
    expect(defaultProgress().skillScores).toEqual({
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    })
  })
})
