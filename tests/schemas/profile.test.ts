import { describe, it, expect } from 'vitest'
import { ProfileSchema } from '../../src/core/schemas/profile.js'

const validProfile = {
  id: 'profile_abc123',
  displayName: 'Mai Van',
  nativeLanguage: 'ru',
  targetLanguage: 'en',
  currentLevel: 'B2',
  skillLevels: {
    grammar: 'B2',
    vocabulary: 'B1',
    listening: 'A2',
    speaking: 'A2',
    writing: 'B1',
  },
  skillScores: {
    grammar: 75,
    vocabulary: 60,
    listening: 40,
    speaking: 35,
    writing: 50,
  },
  dailyGoalMinutes: 30,
  createdAt: '2024-01-15T10:30:00.000Z',
  updatedAt: '2024-06-20T08:00:00.000Z',
}

describe('ProfileSchema', () => {
  it('accepts a fully valid profile', () => {
    const profile = ProfileSchema.parse(validProfile)
    expect(profile.id).toBe('profile_abc123')
    expect(profile.displayName).toBe('Mai Van')
    expect(profile.currentLevel).toBe('B2')
    expect(profile.nativeLanguage).toBe('ru')
    expect(profile.targetLanguage).toBe('en')
    expect(profile.dailyGoalMinutes).toBe(30)
  })

  it('rejects missing id', () => {
    const { id: _id, ...rest } = validProfile
    expect(() => ProfileSchema.parse(rest)).toThrow()
  })

  it('rejects empty id', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, id: '' })).toThrow()
  })

  it('rejects missing displayName', () => {
    const { displayName: _displayName, ...rest } = validProfile
    expect(() => ProfileSchema.parse(rest)).toThrow()
  })

  it('rejects empty displayName', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, displayName: '' })).toThrow()
  })

  it('rejects displayName exceeding 100 characters', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, displayName: 'x'.repeat(101) })).toThrow()
  })

  it('rejects wrong nativeLanguage', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, nativeLanguage: 'fr' })).toThrow()
    expect(() => ProfileSchema.parse({ ...validProfile, nativeLanguage: 'en' })).toThrow()
  })

  it('rejects wrong targetLanguage', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, targetLanguage: 'ru' })).toThrow()
    expect(() => ProfileSchema.parse({ ...validProfile, targetLanguage: 'fr' })).toThrow()
  })

  it('rejects invalid currentLevel', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, currentLevel: 'A1' })).toThrow()
    expect(() => ProfileSchema.parse({ ...validProfile, currentLevel: 'D2' })).toThrow()
  })

  it('rejects invalid level in skillLevels', () => {
    expect(() =>
      ProfileSchema.parse({
        ...validProfile,
        skillLevels: { ...validProfile.skillLevels, grammar: 'A1' },
      })
    ).toThrow()
  })

  it('rejects invalid track key in skillLevels', () => {
    expect(() =>
      ProfileSchema.parse({
        ...validProfile,
        skillLevels: { ...validProfile.skillLevels, reading: 'B1' },
      })
    ).toThrow()
  })

  it('rejects negative skillScore', () => {
    expect(() =>
      ProfileSchema.parse({
        ...validProfile,
        skillScores: { ...validProfile.skillScores, grammar: -1 },
      })
    ).toThrow()
  })

  it('rejects skillScore above 100', () => {
    expect(() =>
      ProfileSchema.parse({
        ...validProfile,
        skillScores: { ...validProfile.skillScores, vocabulary: 101 },
      })
    ).toThrow()
  })

  it('rejects invalid track key in skillScores', () => {
    expect(() =>
      ProfileSchema.parse({
        ...validProfile,
        skillScores: { ...validProfile.skillScores, reading: 50 },
      })
    ).toThrow()
  })

  it('rejects non-positive dailyGoalMinutes', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, dailyGoalMinutes: 0 })).toThrow()
    expect(() => ProfileSchema.parse({ ...validProfile, dailyGoalMinutes: -10 })).toThrow()
  })

  it('rejects non-integer dailyGoalMinutes', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, dailyGoalMinutes: 30.5 })).toThrow()
  })

  it('rejects invalid createdAt datetime', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, createdAt: 'not-a-date' })).toThrow()
  })

  it('rejects invalid updatedAt datetime', () => {
    expect(() => ProfileSchema.parse({ ...validProfile, updatedAt: 'not-a-date' })).toThrow()
  })
})
