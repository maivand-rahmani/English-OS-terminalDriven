import { describe, it, expect } from 'vitest'
import { detectDirection, computeWoW, computeWeeklyTrends } from '../../src/core/analytics/trends.js'
import { AnalyticsStore, initAnalyticsStore, resetAnalyticsStore } from '../../src/core/analytics/analyticsStore.js'

describe('detectDirection', () => {
  it('detects improving trend', () => {
    expect(detectDirection([10, 20, 30, 40, 50], 0.02)).toBe('improving')
  })

  it('detects declining trend', () => {
    expect(detectDirection([50, 40, 30, 20, 10], 0.02)).toBe('declining')
  })

  it('detects plateau', () => {
    expect(detectDirection([30, 31, 29, 30, 31], 0.02)).toBe('plateau')
  })

  it('detects volatile trend', () => {
    expect(detectDirection([10, 90, 10, 90, 10], 0.02)).toBe('volatile')
  })

  it('returns plateau for less than 3 values', () => {
    expect(detectDirection([10, 20], 0.02)).toBe('plateau')
    expect(detectDirection([10], 0.02)).toBe('plateau')
    expect(detectDirection([], 0.02)).toBe('plateau')
  })
})

describe('computeWoW', () => {
  it('detects up direction', () => {
    const wow = computeWoW(200, 100)
    expect(wow.currentValue).toBe(200)
    expect(wow.absoluteChange).toBe(100)
    expect(wow.percentChange).toBe(100)
    expect(wow.direction).toBe('up')
  })

  it('detects down direction', () => {
    const wow = computeWoW(50, 100)
    expect(wow.absoluteChange).toBe(-50)
    expect(wow.percentChange).toBe(-50)
    expect(wow.direction).toBe('down')
  })

  it('detects flat direction for small changes', () => {
    const wow = computeWoW(103, 100)
    expect(wow.direction).toBe('flat')
  })
})

describe('computeWeeklyTrends', () => {
  it('returns empty for empty store', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()
    const trends = computeWeeklyTrends(store)
    expect(trends).toHaveLength(0)
  })

  it('returns trends from weekly aggregates', () => {
    resetAnalyticsStore()
    const store = initAnalyticsStore()

    store.addWeeklyAggregate(makeAggregate('2026-04-20', 150, 3, 0.5))
    store.addWeeklyAggregate(makeAggregate('2026-04-27', 180, 4, 0.55))
    store.addWeeklyAggregate(makeAggregate('2026-05-04', 210, 5, 0.6))
    store.addWeeklyAggregate(makeAggregate('2026-05-11', 240, 6, 0.65))

    const trends = computeWeeklyTrends(store, 4)
    expect(trends.length).toBeGreaterThanOrEqual(3)

    const minutesTrend = trends.find(t => t.metric === 'weekly-study-minutes')
    expect(minutesTrend).toBeDefined()
    expect(minutesTrend!.direction).toBe('improving')
    expect(minutesTrend!.values).toHaveLength(4)
    expect(minutesTrend!.woW).toBeDefined()
    expect(minutesTrend!.woW!.direction).toBe('up')
  })
})

function makeAggregate(weekStart: string, minutes: number, outputDays: number, mastery: number): any {
  return {
    weekStart,
    weekEnd: weekStart,
    totalStudyMinutes: minutes,
    outputDays,
    activeDays: outputDays,
    skillsDelta: { grammar: 3, vocabulary: 2, listening: 1, speaking: -1, writing: 0 },
    conceptsLearned: 5,
    conceptsForgotten: 2,
    topWeakConcepts: [],
    averageMastery: mastery,
  }
}
