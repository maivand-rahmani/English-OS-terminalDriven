import { describe, it, expect } from 'vitest'
import {
  computeStreak,
  getThisWeekSessions,
  getWeeklyMinutes,
  getOutputDaysThisWeek,
  getWeeklySpeakingMinutes,
  getWeeklyWritingWords,
  getInProgressTopics,
  getTopWeakTopics,
  getRecommendedAction,
} from '../../src/core/stats/metrics.js'
import type { StudySession, Mistake } from '../../src/core/schemas/progress.js'

function makeSession(overrides: Partial<StudySession> & { lessonIds?: string[] }): StudySession {
  return {
    id: 'test-session',
    date: new Date().toISOString(),
    durationMinutes: 30,
    tracks: ['grammar'] as const,
    lessonIds: ['lesson-1'],
    speakingMinutes: 5,
    writingWords: 100,
    mistakesCount: 0,
    outputDone: true,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

function makeMistake(overrides: Partial<Mistake> & { patternTags?: string[] }): Mistake {
  return {
    id: 'test-mistake',
    date: new Date().toISOString(),
    track: 'grammar' as const,
    level: 'B1' as const,
    original: 'I have mistake',
    correction: 'I corrected it',
    explanation: 'This is wrong because...',
    patternTags: ['tense-error'],
    severity: 'medium' as const,
    resolved: false,
    ...overrides,
  }
}

describe('computeStreak', () => {
  it('empty sessions → 0', () => {
    expect(computeStreak([])).toBe(0)
  })

  it('session today only → 1', () => {
    const today = new Date().toISOString()
    const sessions = [makeSession({ id: 's1', date: today })]
    expect(computeStreak(sessions)).toBe(1)
  })

  it('sessions today and yesterday → 2', () => {
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)

    const sessions = [
      makeSession({ id: 's1', date: today.toISOString() }),
      makeSession({ id: 's2', date: yesterday.toISOString() }),
    ]
    expect(computeStreak(sessions)).toBe(2)
  })

  it('sessions with gap (today and 2 days ago but not yesterday) → 1', () => {
    const today = new Date()
    const twoDaysAgo = new Date(today)
    twoDaysAgo.setDate(today.getDate() - 2)

    const sessions = [
      makeSession({ id: 's1', date: today.toISOString() }),
      makeSession({ id: 's2', date: twoDaysAgo.toISOString() }),
    ]
    expect(computeStreak(sessions)).toBe(1)
  })
})

describe('getThisWeekSessions', () => {
  it('returns only sessions within current week', () => {
    const now = new Date()
    const sessions = [
      makeSession({ id: 's1', date: now.toISOString() }),
      makeSession({ id: 's2', date: now.toISOString() }),
    ]
    const result = getThisWeekSessions(sessions)
    expect(result).toHaveLength(2)
  })

  it('excludes sessions from last week', () => {
    const lastYear = new Date('2023-01-01').toISOString()
    const sessions = [makeSession({ id: 's1', date: lastYear })]
    const result = getThisWeekSessions(sessions)
    expect(result).toHaveLength(0)
  })
})

describe('getWeeklyMinutes', () => {
  it('two 30-min sessions this week → 60', () => {
    const now = new Date()
    const sessions = [
      makeSession({ id: 's1', durationMinutes: 30, date: now.toISOString() }),
      makeSession({ id: 's2', durationMinutes: 30, date: now.toISOString() }),
    ]
    expect(getWeeklyMinutes(sessions)).toBe(60)
  })

  it('empty → 0', () => {
    expect(getWeeklyMinutes([])).toBe(0)
  })
})

describe('getOutputDaysThisWeek', () => {
  it('two output sessions same day → 1 (unique days)', () => {
    const now = new Date()
    const sessions = [
      makeSession({ id: 's1', outputDone: true, date: now.toISOString() }),
      makeSession({ id: 's2', outputDone: true, date: now.toISOString() }),
    ]
    expect(getOutputDaysThisWeek(sessions)).toBe(1)
  })

  it('no output → 0', () => {
    const now = new Date()
    const sessions = [
      makeSession({ id: 's1', outputDone: false, date: now.toISOString() }),
    ]
    expect(getOutputDaysThisWeek(sessions)).toBe(0)
  })
})

describe('getWeeklySpeakingMinutes', () => {
  it('single session with 15 min → 15', () => {
    const now = new Date()
    const sessions = [makeSession({ id: 's1', speakingMinutes: 15, date: now.toISOString() })]
    expect(getWeeklySpeakingMinutes(sessions)).toBe(15)
  })

  it('multiple → sum', () => {
    const now = new Date()
    const sessions = [
      makeSession({ id: 's1', speakingMinutes: 10, date: now.toISOString() }),
      makeSession({ id: 's2', speakingMinutes: 20, date: now.toISOString() }),
    ]
    expect(getWeeklySpeakingMinutes(sessions)).toBe(30)
  })
})

describe('getWeeklyWritingWords', () => {
  it('single session with 200 words → 200', () => {
    const now = new Date()
    const sessions = [makeSession({ id: 's1', writingWords: 200, date: now.toISOString() })]
    expect(getWeeklyWritingWords(sessions)).toBe(200)
  })

  it('multiple → sum', () => {
    const now = new Date()
    const sessions = [
      makeSession({ id: 's1', writingWords: 100, date: now.toISOString() }),
      makeSession({ id: 's2', writingWords: 300, date: now.toISOString() }),
    ]
    expect(getWeeklyWritingWords(sessions)).toBe(400)
  })
})

describe('getInProgressTopics', () => {
  it('sessions with [a,b] and [b,c], completed [a] → returns [b,c]', () => {
    const sessions = [
      makeSession({ id: 's1', lessonIds: ['a', 'b'] }),
      makeSession({ id: 's2', lessonIds: ['b', 'c'] }),
    ]
    const result = getInProgressTopics(sessions, ['a'])
    expect(result).toEqual(['b', 'c'])
  })

  it('all completed → returns []', () => {
    const sessions = [makeSession({ id: 's1', lessonIds: ['a', 'b'] })]
    const result = getInProgressTopics(sessions, ['a', 'b'])
    expect(result).toEqual([])
  })
})

describe('getTopWeakTopics', () => {
  it('multiple mistakes with varied patterns → top 3 returned with correct counts', () => {
    const mistakes = [
      makeMistake({ id: 'm1', patternTags: ['tense-error'] }),
      makeMistake({ id: 'm2', patternTags: ['tense-error'] }),
      makeMistake({ id: 'm3', patternTags: ['article-error'] }),
      makeMistake({ id: 'm4', patternTags: ['preposition-error'] }),
      makeMistake({ id: 'm5', patternTags: ['preposition-error'] }),
      makeMistake({ id: 'm6', patternTags: ['preposition-error'] }),
    ]
    const result = getTopWeakTopics(mistakes, 3)
    expect(result).toHaveLength(3)
    expect(result[0].pattern).toBe('preposition-error')
    expect(result[0].count).toBe(3)
    expect(result[1].pattern).toBe('tense-error')
    expect(result[1].count).toBe(2)
    expect(result[2].pattern).toBe('article-error')
    expect(result[2].count).toBe(1)
  })

  it('empty mistakes → []', () => {
    expect(getTopWeakTopics([])).toEqual([])
  })
})

describe('getRecommendedAction', () => {
  it('dueMistakesCount > 0 → action is review', () => {
    const result = getRecommendedAction({
      weakestSkill: 'grammar',
      skillScore: 50,
      dueMistakesCount: 1,
      outputDoneToday: true,
      inProgressTopics: [],
    })
    expect(result.action).toBe('review')
  })

  it('!outputDoneToday and no due mistakes → action is output', () => {
    const result = getRecommendedAction({
      weakestSkill: 'grammar',
      skillScore: 50,
      dueMistakesCount: 0,
      outputDoneToday: false,
      inProgressTopics: [],
    })
    expect(result.action).toBe('output')
  })

  it('skillScore < 30, all else satisfied → action is practice', () => {
    const result = getRecommendedAction({
      weakestSkill: 'speaking',
      skillScore: 25,
      dueMistakesCount: 0,
      outputDoneToday: true,
      inProgressTopics: [],
    })
    expect(result.action).toBe('practice')
  })

  it('has in-progress topics, no other issues → action is study', () => {
    const result = getRecommendedAction({
      weakestSkill: 'grammar',
      skillScore: 50,
      dueMistakesCount: 0,
      outputDoneToday: true,
      inProgressTopics: ['lesson-42'],
    })
    expect(result.action).toBe('study')
    expect(result.suggestion).toContain('lesson-42')
  })

  it('nothing pending → action is study with fallback suggestion', () => {
    const result = getRecommendedAction({
      weakestSkill: 'grammar',
      skillScore: 50,
      dueMistakesCount: 0,
      outputDoneToday: true,
      inProgressTopics: [],
    })
    expect(result.action).toBe('study')
    expect(result.suggestion).toContain('eng content list')
  })
})