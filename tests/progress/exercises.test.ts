import { describe, it, expect } from 'vitest'
import { checkAnswer, scoreRound } from '../../src/core/progress/exercises.js'
import type { Exercise } from '../../src/core/content/schemas.js'

function makeExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: 'ex-1',
    type: 'fill-blank',
    prompt: 'Fill in the blank: She ___ (go) to school.',
    answer: 'goes',
    explanation: 'Use goes for third person singular.',
    skillWeights: { grammar: 1 },
    ...overrides,
  }
}

describe('checkAnswer', () => {
  it('exact match returns correct', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, 'goes')
    expect(result.correct).toBe(true)
  })

  it('case-insensitive match', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, 'GoEs')
    expect(result.correct).toBe(true)
  })

  it('whitespace-tolerant match', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, '  goes  ')
    expect(result.correct).toBe(true)
  })

  it('incorrect answer returns not correct', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, 'go')
    expect(result.correct).toBe(false)
  })

  it('handles multiple acceptable answers', () => {
    const ex = makeExercise({ answer: ['went', 'have gone'] })
    const r1 = checkAnswer(ex, 'went')
    const r2 = checkAnswer(ex, 'have gone')
    const r3 = checkAnswer(ex, 'go')
    expect(r1.correct).toBe(true)
    expect(r2.correct).toBe(true)
    expect(r3.correct).toBe(false)
  })

  it('handles free-answer exercises with no answer key', () => {
    const ex = makeExercise({ answer: undefined })
    const result = checkAnswer(ex, 'anything')
    expect(result.correct).toBe(true)
    expect(result.expected).toEqual([])
  })

  it('returns expected answers in result', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, 'goes')
    expect(result.expected).toEqual(['goes'])
  })

  it('returns explanation in result', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, 'goes')
    expect(result.explanation).toBe('Use goes for third person singular.')
  })

  it('fuzzy match: user answer contains expected', () => {
    const ex = makeExercise({ answer: 'goes' })
    const result = checkAnswer(ex, 'she goes to school')
    expect(result.correct).toBe(true)
  })

  it('fuzzy match: expected contains user answer', () => {
    const ex = makeExercise({ answer: 'goes to school' })
    const result = checkAnswer(ex, 'goes')
    expect(result.correct).toBe(true)
  })

  it('punctuation-tolerant match', () => {
    const ex = makeExercise({ answer: 'I have visited London' })
    const result = checkAnswer(ex, 'i have visited london.')
    expect(result.correct).toBe(true)
  })

  it('returns expected as array even for single string answer', () => {
    const ex = makeExercise()
    const result = checkAnswer(ex, 'goes')
    expect(Array.isArray(result.expected)).toBe(true)
    expect(result.expected).toHaveLength(1)
  })
})

describe('scoreRound', () => {
  it('correct answer with streak 0 gives delta +1', () => {
    const result = scoreRound(true, 0)
    expect(result.delta).toBe(1)
    expect(result.reason).toContain('Correct')
  })

  it('correct answer with streak 3 gives delta +4 (1 + streak bonus 3)', () => {
    const result = scoreRound(true, 3)
    expect(result.delta).toBe(4)
  })

  it('correct answer streak bonus caps at 5', () => {
    const result = scoreRound(true, 10)
    expect(result.delta).toBe(6)
  })

  it('incorrect answer gives delta -1', () => {
    const result = scoreRound(false, 0)
    expect(result.delta).toBe(-1)
    expect(result.reason).toContain('Incorrect')
  })

  it('incorrect answer resets streak regardless of current streak', () => {
    const result = scoreRound(false, 5)
    expect(result.delta).toBe(-1)
  })
})
