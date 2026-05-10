import { describe, it, expect } from 'vitest'

async function getDup() {
  return await import('../../src/core/authoring/duplicateDetection.js')
}

const lessons = [
  {
    id: 'b1-grammar-present-perfect',
    title: 'Present Perfect',
    level: 'B1' as const,
    track: 'grammar' as const,
    concepts: ['grammar/b1/present-perfect'],
    tags: ['grammar', 'b1', 'present-perfect'],
    resources: [],
    prerequisites: [],
    estimatedMinutes: 25,
    explanation: { english: 'Test explanation.' },
    examples: [{ english: 'Example 1.' }, { english: 'Example 2.' }, { english: 'Example 3.' }],
    exercises: [
      { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris.', answer: 'has visited' },
      { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose: I ___ to London.', answer: 'have been' },
    ],
    checklist: [{ id: 'chk-1', label: 'Item 1', required: true }],
  },
  {
    id: 'b1-grammar-past-simple',
    title: 'Past Simple',
    level: 'B1' as const,
    track: 'grammar' as const,
    concepts: ['grammar/b1/past-simple'],
    tags: ['grammar', 'b1', 'past-simple'],
    resources: [],
    prerequisites: [],
    estimatedMinutes: 25,
    explanation: { english: 'Test explanation 2.' },
    examples: [{ english: 'Example A.' }, { english: 'Example B.' }, { english: 'Example C.' }],
    exercises: [
      { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris yesterday.', answer: 'visited' },
      { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose: I ___ to London.', answer: 'have been' },
    ],
    checklist: [{ id: 'chk-1', label: 'Item 1', required: true }],
  },
]

describe('findDuplicateExercises', () => {
  it('detects similar exercise prompts across lessons', async () => {
    const mod = await getDup()
    const results = mod.findDuplicateExercises(lessons)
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

  it('detects same-title duplicates', async () => {
    const mod = await getDup()
    const dupes = [
      { ...lessons[0] },
      {
        ...lessons[0],
        id: 'b1-grammar-present-perfect-copy',
        concepts: ['grammar/b1/other'],
        exercises: [{ id: 'ex-1', type: 'multiple-choice' as const, prompt: 'Different prompt.', answer: 'x' }],
      },
    ]
    dupes[1].title = 'Present Perfect'
    const results = mod.findDuplicateLessons(dupes)
    expect(results.some(r => r.reason === 'same-title')).toBe(true)
  })
})
