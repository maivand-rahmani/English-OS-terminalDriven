import { describe, it, expect } from 'vitest'
import { validateContentQuality } from '../../src/core/authoring/qualityValidator.js'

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
  explanation: { english: 'The present perfect connects past actions to the present. It is formed with have/has + past participle.' },
  examples: [
    { english: 'I have visited London.' },
    { english: 'She has eaten lunch.' },
    { english: 'They have finished work.' },
  ],
  exercises: [
    { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris.', answer: 'has visited', explanation: 'has + past participle' },
    { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose: I ___ to London.', answer: 'have been' },
  ],
  checklist: [
    { id: 'chk-1', label: 'Understand form', required: true },
    { id: 'chk-2', label: 'Practice usage', required: true },
  ],
}

describe('validateContentQuality', () => {
  it('returns high score for a valid lesson', () => {
    const result = validateContentQuality(validLesson)
    expect(result.passed).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(70)
  })

  it('flags missing explanation', () => {
    const lesson = { ...validLesson, explanation: { english: '' } }
    const result = validateContentQuality(lesson)
    expect(result.issues.some(i => i.category === 'content')).toBe(true)
  })

  it('flags insufficient examples', () => {
    const lesson = { ...validLesson, examples: [{ english: 'Only one example.' }] }
    const result = validateContentQuality(lesson)
    expect(result.issues.some(i => i.category === 'content')).toBe(true)
  })

  it('flags low exercise count', () => {
    const lesson = { ...validLesson, exercises: [] }
    const result = validateContentQuality(lesson)
    expect(result.issues.some(i => i.category === 'exercises')).toBe(true)
  })

  it('handles invalid input gracefully', () => {
    const result = validateContentQuality(null)
    expect(result.passed).toBe(false)
    expect(result.score).toBeLessThan(100)
  })

  it('handles partial input gracefully', () => {
    const result = validateContentQuality({ id: 'test' })
    expect(result.passed).toBe(false)
    expect(result.score).toBeLessThan(50)
  })
})
