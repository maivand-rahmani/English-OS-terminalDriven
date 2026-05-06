import { describe, it, expect } from 'vitest'
import {
  applyDelta,
  createScoreEvent,
  recordScoreEvent,
  recordLessonCompletion,
  recordExerciseAttempt,
  recordOutputCompletion,
  recordReviewCompletion,
  applyMistakePenalty,
} from '../../src/core/progress/scoring.js'
import type { Progress, ScoreEvent } from '../../src/core/schemas/progress.js'

function baseProgress(): Progress {
  return {
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    completedTopics: [],
    scoreEvents: [],
  }
}

describe('applyDelta', () => {
  it.each([
    [50, 10, 60],
    [0, 0, 0],
    [100, 0, 100],
    [0, -1, 0],
    [100, 1, 100],
    [95, 10, 100],
    [5, -10, 0],
    [70, -30, 40],
    [0, 5, 5],
    [100, -5, 95],
  ])('applyDelta(%i, %i) = %i', (score, delta, expected) => {
    expect(applyDelta(score, delta)).toBe(expected)
  })
})

describe('createScoreEvent', () => {
  it('returns a ScoreEvent with correct shape and values', () => {
    const event = createScoreEvent('grammar', 5, 'test reason', 'lesson')

    expect(event).toHaveProperty('id')
    expect(typeof event.id).toBe('string')
    expect(event.id.length).toBeGreaterThan(0)

    expect(event).toHaveProperty('date')
    expect(() => new Date(event.date)).not.toThrow()
    expect(event.date).toMatch(/^\d{4}-\d{2}-\d{2}T/)

    expect(event.skill).toBe('grammar')
    expect(event.delta).toBe(5)
    expect(event.reason).toBe('test reason')
    expect(event.source).toBe('lesson')
  })

  it('accepts all valid source values', () => {
    const sources: ScoreEvent['source'][] = ['lesson', 'practice', 'speaking', 'writing', 'review', 'manual-log']
    for (const source of sources) {
      const event = createScoreEvent('vocabulary', 0, '', source)
      expect(event.source).toBe(source)
    }
  })

  it('accepts all valid skill tracks', () => {
    const tracks: Progress['skillScores'] = {
      grammar: 0,
      vocabulary: 0,
      listening: 0,
      speaking: 0,
      writing: 0,
    }
    for (const skill of Object.keys(tracks) as Array<keyof typeof tracks>) {
      const event = createScoreEvent(skill, 1, 'test', 'practice')
      expect(event.skill).toBe(skill)
    }
  })

  it('generates unique ids on each call', () => {
    const a = createScoreEvent('grammar', 1, '', 'lesson')
    const b = createScoreEvent('grammar', 1, '', 'lesson')
    expect(a.id).not.toBe(b.id)
  })
})

describe('recordScoreEvent', () => {
  it('updates the correct skill score', () => {
    const progress = baseProgress()
    const event = createScoreEvent('grammar', 5, 'improvement', 'practice')
    const updated = recordScoreEvent(progress, event)

    expect(updated.skillScores.grammar).toBe(15)
  })

  it('appends the event to scoreEvents', () => {
    const progress = baseProgress()
    const event = createScoreEvent('listening', 3, 'good', 'lesson')
    const updated = recordScoreEvent(progress, event)

    expect(updated.scoreEvents).toHaveLength(1)
    expect(updated.scoreEvents[0]).toBe(event)
  })

  it('does not mutate the original progress object', () => {
    const progress = baseProgress()
    const event = createScoreEvent('vocabulary', 10, 'test', 'lesson')
    recordScoreEvent(progress, event)

    expect(progress.skillScores.vocabulary).toBe(10)
    expect(progress.scoreEvents).toHaveLength(0)
  })

  it('preserves all 5 skill keys in skillScores', () => {
    const progress = baseProgress()
    const event = createScoreEvent('grammar', 5, '', 'practice')
    const updated = recordScoreEvent(progress, event)

    expect(Object.keys(updated.skillScores).sort()).toEqual(
      ['grammar', 'listening', 'speaking', 'vocabulary', 'writing'],
    )
  })

  it('clamps the score to 0-100 via applyDelta', () => {
    const progress = baseProgress()
    const event = createScoreEvent('grammar', -20, 'big drop', 'manual-log')
    const updated = recordScoreEvent(progress, event)

    expect(updated.skillScores.grammar).toBe(0)
  })
})

describe('recordLessonCompletion', () => {
  it('applies +3 delta to the given track', () => {
    const progress = baseProgress()
    const updated = recordLessonCompletion(progress, 'lesson-1', 'grammar')

    expect(updated.skillScores.grammar).toBe(13)
  })

  it('sets correct source and reason on the event', () => {
    const progress = baseProgress()
    const updated = recordLessonCompletion(progress, 'lesson-abc', 'vocabulary')
    const event = updated.scoreEvents[0]

    expect(event.source).toBe('lesson')
    expect(event.reason).toBe('Lesson completed: lesson-abc')
    expect(event.delta).toBe(3)
  })

  it('adds lessonId to completedTopics when not already present', () => {
    const progress = baseProgress()
    const updated = recordLessonCompletion(progress, 'present-simple', 'grammar')

    expect(updated.completedTopics).toEqual(['present-simple'])
  })

  it('does not duplicate lessonId in completedTopics', () => {
    const progress: Progress = {
      ...baseProgress(),
      completedTopics: ['present-simple'],
    }
    const updated = recordLessonCompletion(progress, 'present-simple', 'grammar')

    expect(updated.completedTopics).toEqual(['present-simple'])
    expect(updated.completedTopics).toHaveLength(1)
  })
})

describe('recordExerciseAttempt', () => {
  it('applies +2 delta on correct answer', () => {
    const progress = baseProgress()
    const updated = recordExerciseAttempt(progress, true, 'grammar')

    expect(updated.skillScores.grammar).toBe(12)
    expect(updated.scoreEvents[0].reason).toBe('Correct exercise answer')
    expect(updated.scoreEvents[0].source).toBe('practice')
  })

  it('applies -1 delta on incorrect answer', () => {
    const progress = baseProgress()
    const updated = recordExerciseAttempt(progress, false, 'vocabulary')

    expect(updated.skillScores.vocabulary).toBe(9)
    expect(updated.scoreEvents[0].reason).toBe('Incorrect exercise answer')
    expect(updated.scoreEvents[0].source).toBe('practice')
  })
})

describe('recordOutputCompletion', () => {
  it('applies +5 delta for speaking output', () => {
    const progress = baseProgress()
    const updated = recordOutputCompletion(progress, 'speaking', 'speaking')

    expect(updated.skillScores.speaking).toBe(10)
    expect(updated.scoreEvents[0].delta).toBe(5)
    expect(updated.scoreEvents[0].source).toBe('speaking')
    expect(updated.scoreEvents[0].reason).toBe('speaking output completed')
  })

  it('applies +5 delta for writing output', () => {
    const progress = baseProgress()
    const updated = recordOutputCompletion(progress, 'writing', 'writing')

    expect(updated.skillScores.writing).toBe(10)
    expect(updated.scoreEvents[0].delta).toBe(5)
    expect(updated.scoreEvents[0].source).toBe('writing')
    expect(updated.scoreEvents[0].reason).toBe('writing output completed')
  })
})

describe('recordReviewCompletion', () => {
  it('applies +2 per mistake to all 5 skill tracks', () => {
    const progress = baseProgress()
    const updated = recordReviewCompletion(progress, 3)

    expect(updated.skillScores.grammar).toBe(16)
    expect(updated.skillScores.vocabulary).toBe(16)
    expect(updated.skillScores.listening).toBe(11)
    expect(updated.skillScores.speaking).toBe(11)
    expect(updated.skillScores.writing).toBe(11)
  })

  it('creates a score event for each of the 5 tracks', () => {
    const progress = baseProgress()
    const updated = recordReviewCompletion(progress, 1)

    expect(updated.scoreEvents).toHaveLength(5)
    for (const event of updated.scoreEvents) {
      expect(event.source).toBe('review')
      expect(event.reason).toBe('Review completed: 1 mistakes resolved')
      expect(event.delta).toBe(2)
    }
  })

  it('handles zero mistakes resolved (no-op delta)', () => {
    const progress = baseProgress()
    const updated = recordReviewCompletion(progress, 0)

    expect(updated.skillScores.grammar).toBe(10)
    expect(updated.skillScores.vocabulary).toBe(10)
    expect(updated.skillScores.listening).toBe(5)
    expect(updated.skillScores.speaking).toBe(5)
    expect(updated.skillScores.writing).toBe(5)
    expect(updated.scoreEvents).toHaveLength(5)
  })
})

describe('applyMistakePenalty', () => {
  it.each([
    ['low', -1],
    ['medium', -2],
    ['high', -3],
  ] as const)('applies delta %i for %s severity', (severity, expectedDelta) => {
    const progress = baseProgress()
    const updated = applyMistakePenalty(progress, 'grammar', severity)

    expect(updated.skillScores.grammar).toBe(10 + expectedDelta)
    expect(updated.scoreEvents[0].delta).toBe(expectedDelta)
    expect(updated.scoreEvents[0].source).toBe('manual-log')
    expect(updated.scoreEvents[0].reason).toBe(`Mistake penalty: ${severity} severity`)
  })
})

describe('multiple events accumulation', () => {
  it('accumulates score correctly across 3 lesson completions', () => {
    let progress = baseProgress()

    progress = recordLessonCompletion(progress, 'lesson-1', 'grammar')
    progress = recordLessonCompletion(progress, 'lesson-2', 'grammar')
    progress = recordLessonCompletion(progress, 'lesson-3', 'grammar')

    expect(progress.skillScores.grammar).toBe(19)
    expect(progress.scoreEvents).toHaveLength(3)
    expect(progress.completedTopics).toEqual(['lesson-1', 'lesson-2', 'lesson-3'])
  })

  it('accumulates across mixed event types', () => {
    let progress = baseProgress()

    progress = recordLessonCompletion(progress, 'present-simple', 'grammar')
    progress = recordExerciseAttempt(progress, true, 'grammar')
    progress = recordExerciseAttempt(progress, false, 'grammar')

    expect(progress.skillScores.grammar).toBe(14)
    expect(progress.scoreEvents).toHaveLength(3)
    expect(progress.completedTopics).toEqual(['present-simple'])
  })

  it('score event array grows with each event', () => {
    let progress = baseProgress()

    expect(progress.scoreEvents).toHaveLength(0)

    progress = recordLessonCompletion(progress, 'l1', 'grammar')
    expect(progress.scoreEvents).toHaveLength(1)

    progress = recordExerciseAttempt(progress, true, 'vocabulary')
    expect(progress.scoreEvents).toHaveLength(2)

    progress = recordOutputCompletion(progress, 'speaking', 'speaking')
    expect(progress.scoreEvents).toHaveLength(3)

    progress = applyMistakePenalty(progress, 'grammar', 'medium')
    expect(progress.scoreEvents).toHaveLength(4)
  })
})
