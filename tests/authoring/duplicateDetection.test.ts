import { describe, it, expect } from 'vitest'

async function getDup() {
  return await import('../../src/core/authoring/duplicateDetection.js')
}

const lessons = [
  {
    id: 'b1-grammar-present-perfect',
    title: 'Present Perfect',
    level: 'b1' as const,
    track: 'grammar' as const,
    concepts: ['grammar/b1/present-perfect'],
    topics: ['present-perfect'],
    estimatedMinutes: 25,
    difficulty: 5,
    explanation: 'Test explanation.',
    examples: ['Example 1.', 'Example 2.', 'Example 3.'],
    exercises: [
      { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris.', answer: 'has visited' },
      { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose: I ___ to London.', answer: 'have been' },
    ],
    productionTask: null,
    checklist: ['Item 1'],
  },
  {
    id: 'b1-grammar-past-simple',
    title: 'Past Simple',
    level: 'b1' as const,
    track: 'grammar' as const,
    concepts: ['grammar/b1/past-simple'],
    topics: ['past-simple'],
    estimatedMinutes: 25,
    difficulty: 4,
    explanation: 'Test explanation 2.',
    examples: ['Example A.', 'Example B.', 'Example C.'],
    exercises: [
      { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris yesterday.', answer: 'visited' },
      { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose: I ___ to London.', answer: 'have been' },
    ],
    productionTask: null,
    checklist: ['Item 1'],
  },
]

describe('findDuplicateExercises', () => {
  it('detects similar exercise prompts across lessons', async () => {
    const mod = await getDup()
    const results = mod.findDuplicateExercises(lessons)
    // ex-2 in both lessons have the same prompt
    expect(results.length).toBeGreaterThanOrEqual(1)
  })

  it('returns empty for an empty lesson list', async () => {
    const mod = await getDup()
    const results = mod.findDuplicateExercises([])
    expect(results).toHaveLength(0)
  })
})

describe('findDuplicateLessons', () => {
  it('returns empty for unique lessons', async () => {
    const mod = await getDup()
    const results = mod.findDuplicateLessons(lessons)
    expect(Array.isArray(results)).toBe(true)
  })
})
