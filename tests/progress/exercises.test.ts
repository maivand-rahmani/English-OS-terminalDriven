import { describe, it, expect } from 'vitest'
import {
  checkAnswer,
  countExercisesByMode,
  getExerciseDisplayPrompt,
  getExerciseEvaluationMode,
  getExerciseOptions,
  getExercisePracticeModes,
  recommendPracticeMode,
  scoreRound,
  supportsPracticeMode,
} from '../../src/core/progress/exercises.js'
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

  it('prefers expectedAnswers over answer when provided', () => {
    const ex = makeExercise({ answer: 'wrong', expectedAnswers: ['goes'] })
    const result = checkAnswer(ex, 'goes')
    expect(result.correct).toBe(true)
    expect(result.expected).toEqual(['goes'])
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

describe('practice mode helpers', () => {
  it('maps exercise type to default practice mode', () => {
    expect(getExercisePracticeModes(makeExercise())).toEqual(['fill_blank'])
    expect(getExercisePracticeModes(makeExercise({ type: 'multiple-choice' }))).toEqual(['choice'])
    expect(getExercisePracticeModes(makeExercise({ type: 'rewrite' }))).toEqual(['rewrite'])
    expect(getExercisePracticeModes(makeExercise({ type: 'translate' }))).toEqual(['translate'])
    expect(getExercisePracticeModes(makeExercise({ type: 'free-answer' }))).toEqual(['express'])
  })

  it('uses explicit practice modes when provided', () => {
    const ex = makeExercise({ practiceModes: ['express'] })
    expect(getExercisePracticeModes(ex)).toEqual(['express'])
    expect(supportsPracticeMode(ex, 'express')).toBe(true)
  })

  it('derives self-check evaluation mode for free-answer', () => {
    const ex = makeExercise({ type: 'free-answer', answer: undefined })
    expect(getExerciseEvaluationMode(ex)).toBe('self-check')
  })

  it('counts exercises by mode and recommends first available mode', () => {
    const exercises = [
      makeExercise({ type: 'rewrite' }),
      makeExercise({ type: 'translate' }),
      makeExercise({ type: 'free-answer', answer: undefined }),
    ]
    const counts = countExercisesByMode(exercises)
    expect(counts.rewrite).toBe(1)
    expect(counts.translate).toBe(1)
    expect(counts.express).toBe(1)
    expect(recommendPracticeMode(exercises)).toBe('rewrite')
  })

  it('extracts inline multiple-choice options and cleans the display prompt', () => {
    const ex = makeExercise({
      type: 'multiple-choice',
      prompt: 'Choose the best goal: isolated memorisation, contextual use, or no repetition.',
      answer: 'contextual use',
    })

    expect(getExerciseOptions(ex)).toEqual([
      'isolated memorisation',
      'contextual use',
      'no repetition',
    ])
    expect(getExerciseDisplayPrompt(ex)).toBe('Choose the best goal.')
  })
})
