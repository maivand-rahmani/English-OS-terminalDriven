import { describe, it, expect, beforeEach } from 'vitest'
import { detectPlateau, detectRegression, detectImbalance, runFullDiagnostic } from '../../src/core/analytics/diagnostics.js'
import { AnalyticsStore, initAnalyticsStore, resetAnalyticsStore } from '../../src/core/analytics/analyticsStore.js'
import type { ConceptHeatmap } from '../../src/core/analytics/heatmap.js'

function makeStoreWithSnapshots(count: number, minutes: number, scores: Record<string, number>): AnalyticsStore {
  resetAnalyticsStore()
  const store = initAnalyticsStore()
  for (let i = 0; i < count; i++) {
    store.addSnapshot({
      date: `2026-05-${String(i + 1).padStart(2, '0')}`,
      skillScores: { grammar: scores.grammar ?? 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 },
      overallLevel: 'B1',
      studyMinutes: minutes,
      outputDone: true,
      conceptsPracticed: 5,
      conceptsMastered: 2,
      conceptsAtRisk: 1,
      mistakeCount: 3,
      unresolvedMistakes: 1,
      streakDay: i + 1,
      conceptStates: [],
    })
  }
  return store
}

function makeStoreWithDecline(
  count: number,
  skill: string,
  startValue: number,
  endValue: number,
  minutes: number = 30,
): AnalyticsStore {
  resetAnalyticsStore()
  const store = initAnalyticsStore()
  for (let i = 0; i < count; i++) {
    const score = startValue - (startValue - endValue) * (i / Math.max(count - 1, 1))
    const skillScores: Record<string, number> = { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 }
    skillScores[skill] = Math.round(score)
    store.addSnapshot({
      date: `2026-05-${String(i + 1).padStart(2, '0')}`,
      skillScores,
      overallLevel: 'B1',
      studyMinutes: minutes,
      outputDone: true,
      conceptsPracticed: 5,
      conceptsMastered: 2,
      conceptsAtRisk: 1,
      mistakeCount: 3,
      unresolvedMistakes: 1,
      streakDay: i + 1,
      conceptStates: [],
    })
  }
  return store
}

function makeHeatmap(overrides?: Partial<ConceptHeatmap>): ConceptHeatmap {
  return {
    timestamp: '2026-05-10T00:00:00.000Z',
    cells: [],
    bySkill: {
      grammar: { averageMastery: 0.5, conceptCount: 2, atRiskCount: 0, totalPracticeCount: 10 },
      vocabulary: { averageMastery: 0.5, conceptCount: 2, atRiskCount: 1, totalPracticeCount: 5 },
      listening: { averageMastery: 0.5, conceptCount: 1, atRiskCount: 0, totalPracticeCount: 3 },
      speaking: { averageMastery: 0.5, conceptCount: 1, atRiskCount: 0, totalPracticeCount: 2 },
      writing: { averageMastery: 0.5, conceptCount: 1, atRiskCount: 1, totalPracticeCount: 1 },
    },
    byConcept: [],
    overallMastery: 0.5,
    imbalanceScore: 0.1,
    ...overrides,
  }
}

describe('detectPlateau', () => {
  it('returns not-detected for insufficient data', () => {
    const store = makeStoreWithSnapshots(3, 30, { grammar: 50 })
    const result = detectPlateau(store)
    expect(result.detected).toBe(false)
  })

  it('detects plateau in flat study minutes', () => {
    const store = makeStoreWithSnapshots(10, 30, { grammar: 50 })
    const result = detectPlateau(store, 5)
    expect(result.detected).toBe(true)
    expect(result.affectedMetrics).toContain('study-minutes')
  })

  it('returns mild severity for single metric plateau', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()
    for (let i = 0; i < 10; i++) {
      store.addSnapshot({
        date: `2026-05-${String(i + 1).padStart(2, '0')}`,
        skillScores: {
          grammar: 30,
          vocabulary: 50 + i * 5,
          listening: 60 - i * 4,
          speaking: 40 + i * 5,
          writing: 45 + i * 5,
        },
        overallLevel: 'B1',
        studyMinutes: 20 + i * 4,
        outputDone: true,
        conceptsPracticed: 5,
        conceptsMastered: 2,
        conceptsAtRisk: 1,
        mistakeCount: 3,
        unresolvedMistakes: 1,
        streakDay: i + 1,
        conceptStates: [],
      })
    }
    const result = detectPlateau(store, 5)
    expect(result.severity).toBe('mild')
  })
})

describe('detectRegression', () => {
  it('returns not-detected for insufficient data', () => {
    const store = makeStoreWithSnapshots(5, 30, { grammar: 50 })
    const result = detectRegression(store, 3)
    expect(result.detected).toBe(false)
  })

  it('detects regression when scores decline', () => {
    const store = makeStoreWithDecline(21, 'grammar', 65, 25)
    const result = detectRegression(store)
    expect(result.regressedMetrics.length).toBeGreaterThanOrEqual(1)
  })
})

describe('detectImbalance', () => {
  it('returns not-detected for balanced skills', () => {
    const heatmap = makeHeatmap()
    const result = detectImbalance(heatmap, 0.2)
    expect(result.detected).toBe(false)
  })

  it('detects imbalance when gap exceeds threshold', () => {
    const heatmap = makeHeatmap({
      bySkill: {
        grammar: { averageMastery: 0.9, conceptCount: 5, atRiskCount: 0, totalPracticeCount: 50 },
        vocabulary: { averageMastery: 0.85, conceptCount: 4, atRiskCount: 0, totalPracticeCount: 40 },
        listening: { averageMastery: 0.2, conceptCount: 2, atRiskCount: 1, totalPracticeCount: 5 },
        speaking: { averageMastery: 0.25, conceptCount: 2, atRiskCount: 1, totalPracticeCount: 3 },
        writing: { averageMastery: 0.3, conceptCount: 1, atRiskCount: 1, totalPracticeCount: 2 },
      },
    })
    const result = detectImbalance(heatmap, 0.15)
    expect(result.detected).toBe(true)
    expect(result.weakestSkill).toBe('listening')
    expect(result.strongestSkill).toBe('grammar')
    expect(result.gap).toBeGreaterThan(0.15)
  })

  it('returns not-detected for single skill', () => {
    const heatmap = makeHeatmap({
      bySkill: {
        grammar: { averageMastery: 0.5, conceptCount: 1, atRiskCount: 0, totalPracticeCount: 5 },
        vocabulary: { averageMastery: 0, conceptCount: 0, atRiskCount: 0, totalPracticeCount: 0 },
        listening: { averageMastery: 0, conceptCount: 0, atRiskCount: 0, totalPracticeCount: 0 },
        speaking: { averageMastery: 0, conceptCount: 0, atRiskCount: 0, totalPracticeCount: 0 },
        writing: { averageMastery: 0, conceptCount: 0, atRiskCount: 0, totalPracticeCount: 0 },
      },
    })
    const result = detectImbalance(heatmap, 0.15)
    expect(result.detected).toBe(false)
  })
})

describe('runFullDiagnostic', () => {
  it('returns good health when no issues', () => {
    const store = makeStoreWithSnapshots(3, 30, { grammar: 50 })
    const heatmap = makeHeatmap()
    const result = runFullDiagnostic(store, heatmap)
    expect(result.overallHealth).toBe('good')
  })

  it('returns concerning or poor when issues exist', () => {
    const store = makeStoreWithSnapshots(10, 30, { grammar: 30 })
    const heatmap = makeHeatmap({
      bySkill: {
        grammar: { averageMastery: 0.9, conceptCount: 5, atRiskCount: 0, totalPracticeCount: 50 },
        vocabulary: { averageMastery: 0.85, conceptCount: 4, atRiskCount: 0, totalPracticeCount: 40 },
        listening: { averageMastery: 0.2, conceptCount: 2, atRiskCount: 1, totalPracticeCount: 5 },
        speaking: { averageMastery: 0.25, conceptCount: 2, atRiskCount: 1, totalPracticeCount: 3 },
        writing: { averageMastery: 0.3, conceptCount: 1, atRiskCount: 1, totalPracticeCount: 2 },
      },
    })
    const result = runFullDiagnostic(store, heatmap)
    expect(['concerning', 'poor']).toContain(result.overallHealth)
  })
})
