import { describe, it, expect } from 'vitest'
import {
  createMistake,
  resolveMistake,
  getUnresolvedMistakes,
  getDueMistakes,
  getMistakePatterns,
  getMistakesByTrack,
  countMistakesByTrack,
} from '../../src/core/progress/mistakes.js'

describe('createMistake', () => {
  it('creates a mistake with correct shape', () => {
    const mistake = createMistake({
      track: 'grammar',
      level: 'B1',
      original: 'I have went',
      correction: 'I went',
      explanation: 'Use past simple for finished actions',
      topicId: 'past-simple',
      patternTags: ['past-tense', 'irregular-verbs'],
      severity: 'medium',
    })

    expect(mistake).toHaveProperty('id')
    expect(typeof mistake.id).toBe('string')
    expect(mistake.track).toBe('grammar')
    expect(mistake.level).toBe('B1')
    expect(mistake.original).toBe('I have went')
    expect(mistake.correction).toBe('I went')
    expect(mistake.patternTags).toEqual(['past-tense', 'irregular-verbs'])
    expect(mistake.severity).toBe('medium')
    expect(mistake.resolved).toBe(false)
    expect(mistake).toHaveProperty('date')
    expect(() => new Date(mistake.date)).not.toThrow()
  })

  it('uses defaults for optional fields', () => {
    const mistake = createMistake({
      track: 'vocabulary',
      level: 'A2',
      original: 'big problem',
      correction: 'major problem',
      explanation: 'Better collocation',
    })

    expect(mistake.patternTags).toEqual([])
    expect(mistake.severity).toBe('medium')
    expect(mistake.topicId).toBeUndefined()
  })
})

describe('resolveMistake', () => {
  it('marks a mistake as resolved', () => {
    const mistake = createMistake({
      track: 'grammar',
      level: 'B1',
      original: 'test',
      correction: 'tested',
      explanation: 'regular past tense',
    })

    const resolved = resolveMistake(mistake)
    expect(resolved.resolved).toBe(true)
    // Original is unchanged
    expect(mistake.resolved).toBe(false)
  })
})

describe('getUnresolvedMistakes', () => {
  it('returns only unresolved mistakes', () => {
    const m1 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    const m2 = { ...createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' }), resolved: true }
    const m3 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })

    const unresolved = getUnresolvedMistakes([m1, m2, m3])
    expect(unresolved).toHaveLength(2)
    expect(unresolved[0].id).toBe(m1.id)
    expect(unresolved[1].id).toBe(m3.id)
  })
})

describe('getDueMistakes', () => {
  it('returns unresolved mistakes within max age', () => {
    const old = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    // Manually set date to 14 days ago
    const oldDate = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
    const oldMistake = { ...old, date: oldDate }
    const fresh = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })

    const due = getDueMistakes([oldMistake, fresh], 7)
    expect(due).toHaveLength(1)
    expect(due[0].id).toBe(fresh.id)
  })

  it('excludes resolved mistakes', () => {
    const resolved = { ...createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' }), resolved: true }
    const due = getDueMistakes([resolved], 7)
    expect(due).toHaveLength(0)
  })
})

describe('getMistakePatterns', () => {
  it('groups mistakes by pattern tag', () => {
    const m1 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['past-tense'] })
    const m2 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['past-tense', 'irregular'] })
    const m3 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['articles'] })

    const patterns = getMistakePatterns([m1, m2, m3])
    const pastTense = patterns.find((p) => p.pattern === 'past-tense')
    const articles = patterns.find((p) => p.pattern === 'articles')

    expect(pastTense?.count).toBe(2)
    expect(articles?.count).toBe(1)
  })

  it('excludes resolved mistakes from patterns', () => {
    const unresolved = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['past-tense'] })
    const resolved = { ...createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['past-tense'] }), resolved: true }

    const patterns = getMistakePatterns([unresolved, resolved])
    const pastTense = patterns.find((p) => p.pattern === 'past-tense')
    expect(pastTense?.count).toBe(1)
  })

  it('sorts patterns by count descending', () => {
    const m1 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['common'] })
    const m2 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['common'] })
    const m3 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c', patternTags: ['rare'] })

    const patterns = getMistakePatterns([m1, m2, m3])
    expect(patterns[0].count).toBeGreaterThanOrEqual(patterns[1]?.count ?? 0)
  })
})

describe('getMistakesByTrack', () => {
  it('filters mistakes by track', () => {
    const m1 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    const m2 = createMistake({ track: 'vocabulary', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    const m3 = { ...createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' }), resolved: true }

    const grammarMistakes = getMistakesByTrack([m1, m2, m3], 'grammar')
    expect(grammarMistakes).toHaveLength(1)
    expect(grammarMistakes[0].id).toBe(m1.id)
  })
})

describe('countMistakesByTrack', () => {
  it('counts unresolved mistakes per track', () => {
    const m1 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    const m2 = createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    const m3 = createMistake({ track: 'vocabulary', level: 'A2', original: 'a', correction: 'b', explanation: 'c' })
    const m4 = { ...createMistake({ track: 'grammar', level: 'A2', original: 'a', correction: 'b', explanation: 'c' }), resolved: true }

    const counts = countMistakesByTrack([m1, m2, m3, m4])
    expect(counts.grammar).toBe(2)
    expect(counts.vocabulary).toBe(1)
    expect(counts.listening).toBe(0)
    expect(counts.speaking).toBe(0)
    expect(counts.writing).toBe(0)
  })
})
