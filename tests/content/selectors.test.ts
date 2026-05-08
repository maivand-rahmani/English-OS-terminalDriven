import { describe, it, expect } from 'vitest'
import {
  findWeakestSkill,
  selectLessonForTrack,
  selectWeakSkillLesson,
  selectPracticeLessons,
  getDueTopics,
} from '../../src/core/content/selectors.js'
import type { Lesson } from '../../src/core/content/schemas.js'
import type { Mistake } from '../../src/core/schemas/progress.js'

function makeLesson(overrides?: Partial<Lesson>): Lesson {
  return {
    id: 'b1-present-perfect',
    title: 'Present Perfect',
    level: 'B1',
    track: 'grammar',
    estimatedMinutes: 20,
    tags: [],
    prerequisites: [],
    explanation: { english: 'Test explanation' },
    examples: [],
    checklist: [],
    exercises: [],
    ...overrides,
  }
}

function makeMistake(overrides?: Partial<Mistake>): Mistake {
  return {
    id: 'mistake-1',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    track: 'grammar',
    level: 'B1',
    original: 'I have done it yesterday',
    correction: 'I did it yesterday',
    explanation: 'Use past simple with exact time',
    patternTags: ['past-simple-vs-present-perfect'],
    severity: 'high',
    resolved: false,
    ...overrides,
  }
}

describe('findWeakestSkill', () => {
  it('returns the skill with the lowest score', () => {
    const scores = { grammar: 50, vocabulary: 50, listening: 10, speaking: 30, writing: 40 }
    const result = findWeakestSkill(scores)
    expect(result.skill).toBe('listening')
    expect(result.score).toBe(10)
  })

  it('returns grammar when all scores are equal', () => {
    const scores = { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 }
    const result = findWeakestSkill(scores)
    expect(result.skill).toBe('grammar')
  })

  it('handles zero scores', () => {
    const scores = { grammar: 0, vocabulary: 0, listening: 0, speaking: 0, writing: 0 }
    const result = findWeakestSkill(scores)
    expect(result.score).toBe(0)
  })
})

describe('selectLessonForTrack', () => {
  it('returns null when no lessons exist for the track', () => {
    const result = selectLessonForTrack([], 'grammar', [], 'B1')
    expect(result).toBeNull()
  })

  it('returns null when all lessons are completed', () => {
    const lessons = [makeLesson({ id: 'g1', track: 'grammar' })]
    const result = selectLessonForTrack(lessons, 'grammar', ['g1'], 'B1')
    expect(result).toBeNull()
  })

  it('prefers lesson at or below profile level, shortest first', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar', level: 'C1', estimatedMinutes: 10 }),
      makeLesson({ id: 'g2', track: 'grammar', level: 'B1', estimatedMinutes: 30 }),
      makeLesson({ id: 'g3', track: 'grammar', level: 'A2', estimatedMinutes: 15 }),
    ]
    const result = selectLessonForTrack(lessons, 'grammar', [], 'B1')
    // A2 and B1 are at/below B1; A2 is shortest → g3
    expect(result!.id).toBe('g3')
  })

  it('falls back to above-level when no lessons at or below level', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar', level: 'C1', estimatedMinutes: 10 }),
      makeLesson({ id: 'g2', track: 'grammar', level: 'C2', estimatedMinutes: 5 }),
    ]
    const result = selectLessonForTrack(lessons, 'grammar', [], 'B1')
    expect(result!.id).toBe('g2')
  })
})

describe('selectWeakSkillLesson', () => {
  it('returns lesson from the weakest skill track', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar' }),
      makeLesson({ id: 'l1', track: 'listening', level: 'A2', estimatedMinutes: 10 }),
    ]
    const scores = { grammar: 50, vocabulary: 50, listening: 10, speaking: 50, writing: 50 }
    const result = selectWeakSkillLesson(lessons, scores, [], 'B1')
    expect(result.track).toBe('listening')
    expect(result.lesson!.id).toBe('l1')
  })

  it('returns null lesson when weakest track has no uncompleted lessons', () => {
    const lessons = [makeLesson({ id: 'g1', track: 'grammar' })]
    const scores = { grammar: 50, vocabulary: 50, listening: 10, speaking: 50, writing: 50 }
    const result = selectWeakSkillLesson(lessons, scores, [], 'B1')
    expect(result.lesson).toBeNull()
    expect(result.track).toBe('listening')
  })
})

describe('selectPracticeLessons', () => {
  it('returns uncompleted lessons sorted by shortest first', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar', estimatedMinutes: 30 }),
      makeLesson({ id: 'g2', track: 'grammar', estimatedMinutes: 10 }),
    ]
    const result = selectPracticeLessons(lessons, 'grammar', [], 2)
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe('g2')
  })

  it('returns empty array when no lessons for track', () => {
    const result = selectPracticeLessons([], 'grammar', [], 1)
    expect(result).toEqual([])
  })

  it('excludes completed lessons', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar' }),
      makeLesson({ id: 'g2', track: 'grammar' }),
    ]
    const result = selectPracticeLessons(lessons, 'grammar', ['g1'], 1)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('g2')
  })

  it('respects count parameter', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar' }),
      makeLesson({ id: 'g2', track: 'grammar' }),
      makeLesson({ id: 'g3', track: 'grammar' }),
    ]
    expect(selectPracticeLessons(lessons, 'grammar', [], 1)).toHaveLength(1)
    expect(selectPracticeLessons(lessons, 'grammar', [], 3)).toHaveLength(3)
  })
})

describe('getDueTopics', () => {
  it('returns lessons with unresolved mistakes having matching topicId', () => {
    const lessons = [makeLesson({ id: 'b1-present-perfect', title: 'Present Perfect' })]
    const mistakes = [
      makeMistake({ topicId: 'b1-present-perfect', resolved: false }),
      makeMistake({ topicId: 'b1-present-perfect', resolved: false }),
    ]
    const result = getDueTopics(lessons, mistakes)
    expect(result).toHaveLength(1)
    expect(result[0].lesson.id).toBe('b1-present-perfect')
    expect(result[0].mistakeCount).toBe(2)
  })

  it('returns empty when no unresolved mistakes match any lesson', () => {
    const lessons = [makeLesson({ id: 'b1-present-perfect' })]
    const mistakes = [makeMistake({ topicId: 'nonexistent', resolved: false })]
    const result = getDueTopics(lessons, mistakes)
    expect(result).toEqual([])
  })

  it('returns empty when mistakes are resolved', () => {
    const lessons = [makeLesson({ id: 'b1-present-perfect' })]
    const mistakes = [makeMistake({ topicId: 'b1-present-perfect', resolved: true })]
    const result = getDueTopics(lessons, mistakes)
    expect(result).toEqual([])
  })

  it('sorts by mistake count descending', () => {
    const lessons = [
      makeLesson({ id: 'topic-1', title: 'Topic 1' }),
      makeLesson({ id: 'topic-2', title: 'Topic 2' }),
    ]
    const mistakes = [
      makeMistake({ id: 'm1', topicId: 'topic-1', resolved: false }),
      makeMistake({ id: 'm2', topicId: 'topic-1', resolved: false }),
      makeMistake({ id: 'm3', topicId: 'topic-2', resolved: false }),
    ]
    const result = getDueTopics(lessons, mistakes)
    expect(result[0].lesson.id).toBe('topic-1')
    expect(result[0].mistakeCount).toBe(2)
    expect(result[1].lesson.id).toBe('topic-2')
    expect(result[1].mistakeCount).toBe(1)
  })
})
