import { describe, it, expect } from 'vitest'

async function getModule() {
  return await import('../../src/core/authoring/educationalHeuristics.js')
}

const baseLesson = {
  id: 'b1-present-perfect',
  title: 'Present Perfect',
  level: 'B1' as const,
  track: 'grammar' as const,
  concepts: ['grammar/b1/present-perfect'],
  tags: ['grammar', 'b1', 'present-perfect'],
  resources: [],
  prerequisites: [],
  estimatedMinutes: 25,
  explanation: { english: 'The present perfect connects past actions to the present. It uses have/has + past participle.' },
  examples: [
    { english: 'I have visited London.' },
    { english: 'She has eaten lunch.' },
    { english: 'They have finished work.' },
  ],
  exercises: [
    { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris.', answer: 'has visited', explanation: 'have/has + past participle', difficulty: 3 },
    { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose the correct option.', answer: 'have been', difficulty: 4 },
    { id: 'ex-3', type: 'rewrite' as const, prompt: 'Rewrite this sentence.', answer: 'I have gone.', difficulty: 5 },
  ],
  checklist: [
    { id: 'chk-1', label: 'Understand form', required: true },
    { id: 'chk-2', label: 'Practice usage', required: true },
    { id: 'chk-3', label: 'Review exceptions', required: false },
  ],
  commonMistakes: [{ pattern: 'I have been to Paris yesterday', correction: 'I went to Paris yesterday' }],
}

describe('checkHeuristics', () => {
  it('returns check results with all expected fields', async () => {
    const mod = await getModule()
    const results = mod.checkHeuristics(baseLesson)
    expect(Array.isArray(results)).toBe(true)
    expect(results.length).toBeGreaterThan(0)
    for (const r of results) {
      expect(r).toHaveProperty('id')
      expect(r).toHaveProperty('name')
      expect(r).toHaveProperty('passed')
      expect(r).toHaveProperty('severity')
      expect(r).toHaveProperty('message')
    }
  })

  it('checks for learning objectives', async () => {
    const mod = await getModule()
    const results = mod.checkHeuristics(baseLesson)
    const hasObjectives = results.find(r => r.id === 'has-learning-objectives')
    expect(hasObjectives).toBeTruthy()
  })

  it('checks exercise type variety', async () => {
    const mod = await getModule()
    const results = mod.checkHeuristics(baseLesson)
    const variety = results.find(r => r.id === 'exercise-type-variety')
    expect(variety).toBeTruthy()
  })
})

describe('generateAuthorGuidelines', () => {
  it('returns a non-empty markdown string', async () => {
    const mod = await getModule()
    const guidelines = mod.generateAuthorGuidelines()
    expect(typeof guidelines).toBe('string')
    expect(guidelines.length).toBeGreaterThan(100)
  })
})
