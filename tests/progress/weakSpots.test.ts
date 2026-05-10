import { describe, it, expect } from 'vitest'
import { findWeakestSkill, findWeakSpots, findWeakConcepts, findStagnantConcepts, findRegressedConcepts } from '../../src/core/progress/weakSpots.js'
import { AnalyticsStore, initAnalyticsStore, resetAnalyticsStore } from '../../src/core/analytics/analyticsStore.js'
import type { ConceptHeatmap } from '../../src/core/analytics/heatmap.js'

describe('findWeakestSkill', () => {
  it('returns correct lowest skill', () => {
    const scores = { grammar: 80, vocabulary: 70, listening: 50, speaking: 45, writing: 55 }
    const result = findWeakestSkill(scores)
    expect(result.skill).toBe('speaking')
    expect(result.score).toBe(45)
  })

  it('tie → returns first in canonical order', () => {
    const scores = { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 }
    const result = findWeakestSkill(scores)
    expect(result.skill).toBe('grammar')
    expect(result.score).toBe(50)
  })

  it('all equal → returns first (grammar)', () => {
    const scores = { grammar: 30, vocabulary: 30, listening: 30, speaking: 30, writing: 30 }
    const result = findWeakestSkill(scores)
    expect(result.skill).toBe('grammar')
    expect(result.score).toBe(30)
  })
})

describe('findWeakSpots', () => {
  const defaultScores = { grammar: 10, vocabulary: 10, listening: 5, speaking: 5, writing: 5 }

  it('default threshold (30) with default scores → all 5 skills returned', () => {
    const result = findWeakSpots(defaultScores)
    expect(result).toHaveLength(5)
    expect(result.map((r) => r.skill)).toEqual(['listening', 'speaking', 'writing', 'grammar', 'vocabulary'])
  })

  it('custom threshold', () => {
    const scores = { grammar: 10, vocabulary: 40, listening: 5, speaking: 25, writing: 5 }
    const result = findWeakSpots(scores, 30)
    expect(result).toHaveLength(4)
    expect(result.map((r) => r.skill)).toEqual(['listening', 'writing', 'grammar', 'speaking'])
  })

  it('some skills above threshold are excluded', () => {
    const scores = { grammar: 10, vocabulary: 35, listening: 5, speaking: 25, writing: 5 }
    const result = findWeakSpots(scores, 30)
    expect(result).toHaveLength(4)
    expect(result.find((r) => r.skill === 'vocabulary')).toBeUndefined()
  })

  it('all above threshold → empty array', () => {
    const scores = { grammar: 40, vocabulary: 50, listening: 45, speaking: 55, writing: 60 }
    const result = findWeakSpots(scores, 30)
    expect(result).toHaveLength(0)
  })

  it('returns sorted ascending', () => {
    const scores = { grammar: 20, vocabulary: 10, listening: 5, speaking: 15, writing: 8 }
    const result = findWeakSpots(scores, 30)
    expect(result[0].skill).toBe('listening')
    expect(result[0].score).toBe(5)
    expect(result[4].skill).toBe('grammar')
    expect(result[4].score).toBe(20)
  })
})

describe('findWeakConcepts', () => {
  it('returns concepts below threshold', () => {
    const heatmap: ConceptHeatmap = {
      timestamp: '2026-05-10T00:00:00.000Z',
      cells: [
        { conceptId: 'grammar/tenses', skill: 'grammar', mastery: 0.2, confidence: 0.3, retention: 0.4, risk: 'high', practiceCount: 1 },
        { conceptId: 'vocabulary/daily', skill: 'vocabulary', mastery: 0.8, confidence: 0.7, retention: 0.6, risk: 'low', practiceCount: 5 },
        { conceptId: 'grammar/verbs', skill: 'grammar', mastery: 0.25, confidence: 0.3, retention: 0.4, risk: 'high', practiceCount: 2 },
      ],
      bySkill: {} as any,
      byConcept: [],
      overallMastery: 0.5,
      imbalanceScore: 0.1,
    }
    const weak = findWeakConcepts(heatmap, 0.3)
    expect(weak).toHaveLength(2)
    expect(weak[0].conceptId).toBe('grammar/tenses')
    expect(weak[1].conceptId).toBe('grammar/verbs')
  })

  it('returns empty for all strong concepts', () => {
    const heatmap: ConceptHeatmap = {
      timestamp: '2026-05-10T00:00:00.000Z',
      cells: [
        { conceptId: 'grammar/tenses', skill: 'grammar', mastery: 0.8, confidence: 0.7, retention: 0.6, risk: 'low', practiceCount: 10 },
      ],
      bySkill: {} as any,
      byConcept: [],
      overallMastery: 0.8,
      imbalanceScore: 0.1,
    }
    expect(findWeakConcepts(heatmap)).toHaveLength(0)
  })
})

describe('findStagnantConcepts', () => {
  it('returns stagnant concepts', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()
    for (let i = 0; i < 10; i++) {
      store.addSnapshot({
        date: `2026-05-${String(i + 1).padStart(2, '0')}`,
        skillScores: { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 },
        overallLevel: 'B1',
        studyMinutes: 30,
        outputDone: true,
        conceptsPracticed: 5,
        conceptsMastered: 2,
        conceptsAtRisk: 1,
        mistakeCount: 3,
        unresolvedMistakes: 1,
        streakDay: 1,
        conceptStates: [
          { conceptId: 'grammar/tenses', mastery: 0.5, confidence: 0.5, retention: 0.4, practiceCount: 5 },
        ],
      })
    }
    const stagnant = findStagnantConcepts(store, 3)
    expect(stagnant).toContain('grammar/tenses')
  })

  it('returns empty for insufficient data', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()
    expect(findStagnantConcepts(store, 7)).toHaveLength(0)
  })
})

describe('findRegressedConcepts', () => {
  it('returns empty for insufficient data', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()
    expect(findRegressedConcepts(store)).toHaveLength(0)
  })

  it('detects concept regression', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()
    // First 7 days: high mastery
    for (let i = 0; i < 7; i++) {
      store.addSnapshot({
        date: `2026-05-${String(i + 1).padStart(2, '0')}`,
        skillScores: { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 },
        overallLevel: 'B1',
        studyMinutes: 30,
        outputDone: true,
        conceptsPracticed: 5,
        conceptsMastered: 2,
        conceptsAtRisk: 1,
        mistakeCount: 3,
        unresolvedMistakes: 1,
        streakDay: i + 1,
        conceptStates: [
          { conceptId: 'grammar/tenses', mastery: 0.8, confidence: 0.7, retention: 0.6, practiceCount: 10 },
        ],
      })
    }
    // Next 7 days: lower mastery
    for (let i = 7; i < 14; i++) {
      store.addSnapshot({
        date: `2026-05-${String(i + 1).padStart(2, '0')}`,
        skillScores: { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 },
        overallLevel: 'B1',
        studyMinutes: 30,
        outputDone: true,
        conceptsPracticed: 2,
        conceptsMastered: 0,
        conceptsAtRisk: 1,
        mistakeCount: 5,
        unresolvedMistakes: 2,
        streakDay: i + 1,
        conceptStates: [
          { conceptId: 'grammar/tenses', mastery: 0.4, confidence: 0.3, retention: 0.2, practiceCount: 12 },
        ],
      })
    }
    const regressed = findRegressedConcepts(store)
    expect(regressed.length).toBeGreaterThanOrEqual(1)
    expect(regressed[0].decline).toBeLessThan(-0.05)
  })
})