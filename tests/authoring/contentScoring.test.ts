import { describe, it, expect } from 'vitest'
import { scoreLesson } from '../../src/core/authoring/contentScoring.js'

const validLesson = {
  id: 'b1-present-perfect',
  title: 'Present Perfect',
  level: 'B1' as const,
  track: 'grammar' as const,
  concepts: ['grammar/b1/present-perfect'],
  tags: ['grammar', 'b1', 'present-perfect'],
  resources: [],
  prerequisites: [],
  estimatedMinutes: 25,
  explanation: { english: 'The present perfect connects past actions to the present.' },
  examples: [
    { english: 'I have visited London.' },
    { english: 'She has eaten lunch.' },
    { english: 'They have finished work.' },
  ],
  exercises: [
    { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris.', answer: 'has visited' },
    { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose: I ___ to London.', answer: 'have been' },
    { id: 'ex-3', type: 'rewrite' as const, prompt: 'Rewrite: I visited Paris.', answer: 'I have visited Paris.' },
  ],
  checklist: [
    { id: 'chk-1', label: 'Understand form', required: true },
    { id: 'chk-2', label: 'Practice usage', required: true },
  ],
}

describe('scoreLesson', () => {
  it('returns a score object with all dimensions', () => {
    const score = scoreLesson(validLesson)
    expect(score).toHaveProperty('explanationScore')
    expect(score).toHaveProperty('exerciseScore')
    expect(score).toHaveProperty('productionScore')
    expect(score).toHaveProperty('structureScore')
    expect(score).toHaveProperty('total')
    expect(score).toHaveProperty('maxTotal')
    expect(score.maxTotal).toBeGreaterThan(0)
  })

  it('scores a lesson with production task higher', () => {
    const withProduction = {
      ...validLesson,
      productionTask: {
        id: 'prod-1',
        mode: 'speaking' as const,
        prompt: 'Describe your daily routine',
        minWords: 50,
        feedbackRubric: ['uses present simple', 'includes time expressions'],
      },
    }
    const score = scoreLesson(withProduction)
    const without = scoreLesson(validLesson)
    expect(score.total).toBeGreaterThan(without.total)
  })

  it('returns zeroed scores for invalid input', () => {
    const score = scoreLesson(null)
    expect(score.total).toBe(0)
  })

  it('handles minimal lesson', () => {
    const minimal = {
      id: 'minimal',
      title: 'Minimal',
      level: 'A2' as const,
      track: 'grammar' as const,
      concepts: ['grammar/a2/basics'],
      tags: ['grammar', 'a2', 'basics'],
      resources: [],
      prerequisites: [],
      estimatedMinutes: 10,
      explanation: { english: 'Basic grammar.' },
      examples: [{ english: 'Example 1.' }],
      exercises: [{ id: 'ex-1', type: 'fill-blank' as const, prompt: 'Fill: I ___ a student.', answer: 'am' }],
      checklist: [{ id: 'chk-1', label: 'Learn basics', required: true }],
    }
    const score = scoreLesson(minimal)
    expect(score.total).toBeGreaterThanOrEqual(0)
  })
})
