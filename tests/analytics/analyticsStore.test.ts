import { describe, it, expect, beforeEach } from 'vitest'
import { AnalyticsStore, initAnalyticsStore, resetAnalyticsStore, getAnalyticsStore, hasAnalyticsStore } from '../../src/core/analytics/analyticsStore.js'

describe('AnalyticsStore', () => {
  let store: AnalyticsStore

  beforeEach(() => {
    resetAnalyticsStore()
    store = initAnalyticsStore()
  })

  it('starts empty', () => {
    expect(store.snapshotCount).toBe(0)
    expect(store.weeklyCount).toBe(0)
    expect(store.getLatestSnapshot()).toBeUndefined()
  })

  it('addSnapshot stores and retrieves a snapshot', () => {
    store.addSnapshot(makeSnapshot('2026-05-10', { grammar: 50 }))
    expect(store.snapshotCount).toBe(1)
    const latest = store.getLatestSnapshot()
    expect(latest?.date).toBe('2026-05-10')
  })

  it('getSnapshots filters by date range', () => {
    store.addSnapshot(makeSnapshot('2026-05-08', { grammar: 40 }))
    store.addSnapshot(makeSnapshot('2026-05-10', { grammar: 50 }))
    store.addSnapshot(makeSnapshot('2026-05-12', { grammar: 60 }))

    const filtered = store.getSnapshots('2026-05-09', '2026-05-11')
    expect(filtered).toHaveLength(1)
    expect(filtered[0].date).toBe('2026-05-10')
  })

  it('getSnapshots returns empty for non-overlapping range', () => {
    store.addSnapshot(makeSnapshot('2026-05-10', { grammar: 50 }))
    expect(store.getSnapshots('2026-06-01', '2026-06-30')).toHaveLength(0)
  })

  it('addWeeklyAggregate stores and retrieves', () => {
    store.addWeeklyAggregate(makeWeekly('2026-05-04'))
    expect(store.weeklyCount).toBe(1)
    expect(store.getLatestWeeklyAggregate()?.weekStart).toBe('2026-05-04')
  })

  it('getWeeklyAggregates returns most recent first', () => {
    store.addWeeklyAggregate(makeWeekly('2026-04-27'))
    store.addWeeklyAggregate(makeWeekly('2026-05-04'))
    const weeks = store.getWeeklyAggregates()
    expect(weeks[0].weekStart).toBe('2026-05-04')
    expect(weeks[1].weekStart).toBe('2026-04-27')
  })

  it('getWeeklyAggregates limits results', () => {
    store.addWeeklyAggregate(makeWeekly('2026-04-20'))
    store.addWeeklyAggregate(makeWeekly('2026-04-27'))
    store.addWeeklyAggregate(makeWeekly('2026-05-04'))
    expect(store.getWeeklyAggregates(2)).toHaveLength(2)
  })
})

describe('Singleton', () => {
  beforeEach(() => resetAnalyticsStore())

  it('initAnalyticsStore creates instance', () => {
    const s = initAnalyticsStore()
    expect(s).toBeInstanceOf(AnalyticsStore)
    expect(hasAnalyticsStore()).toBe(true)
  })

  it('getAnalyticsStore returns same instance', () => {
    const s1 = initAnalyticsStore()
    const s2 = getAnalyticsStore()
    expect(s1).toBe(s2)
  })

  it('getAnalyticsStore throws if not initialized', () => {
    expect(() => getAnalyticsStore()).toThrow('AnalyticsStore')
  })

  it('resetAnalyticsStore clears instance', () => {
    initAnalyticsStore()
    expect(hasAnalyticsStore()).toBe(true)
    resetAnalyticsStore()
    expect(hasAnalyticsStore()).toBe(false)
  })

  it('initAnalyticsStore re-creates after reset', () => {
    initAnalyticsStore()
    resetAnalyticsStore()
    const s = initAnalyticsStore()
    expect(s.snapshotCount).toBe(0)
  })
})

// ── Helpers ──

function makeSnapshot(date: string, overrides?: Record<string, number>): any {
  return {
    date,
    skillScores: {
      grammar: overrides?.grammar ?? 50,
      vocabulary: 50,
      listening: 50,
      speaking: 50,
      writing: 50,
    },
    overallLevel: 'B1',
    studyMinutes: 30,
    outputDone: true,
    conceptsPracticed: 5,
    conceptsMastered: 2,
    conceptsAtRisk: 1,
    mistakeCount: 3,
    unresolvedMistakes: 1,
    streakDay: 1,
    conceptStates: [{
      conceptId: 'test-concept',
      mastery: 0.7,
      confidence: 0.6,
      retention: 0.5,
      practiceCount: 3,
    }],
  }
}

function makeWeekly(weekStart: string): any {
  return {
    weekStart,
    weekEnd: weekStart, // simplified
    totalStudyMinutes: 210,
    outputDays: 5,
    activeDays: 6,
    skillsDelta: { grammar: 5, vocabulary: 3, listening: -2, speaking: 4, writing: 1 },
    conceptsLearned: 5,
    conceptsForgotten: 2,
    topWeakConcepts: ['present-perfect'],
    averageMastery: 0.65,
  }
}
