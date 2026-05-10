import type { AnalyticsStore } from './analyticsStore.js'
import type { SkillTrack } from '../schemas/common.js'

export interface WeekOverWeek {
  metric: string
  currentValue: number
  previousValue: number
  absoluteChange: number
  percentChange: number
  direction: 'up' | 'down' | 'flat'
}

export interface MetricTrend {
  metric: string
  values: number[]
  direction: 'improving' | 'declining' | 'plateau' | 'volatile'
  slope: number
  mean: number
  stdDev: number
  windowDays: number
  woW?: WeekOverWeek
}

const SKILLS: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

/**
 * Compute linear regression slope for an array of values.
 * Returns the slope (per index step).
 */
function computeSlope(values: number[]): number {
  if (values.length < 2) return 0
  const n = values.length
  const indices = values.map((_, i) => i)
  const meanX = (n - 1) / 2
  const meanY = values.reduce((a, b) => a + b, 0) / n

  let numerator = 0
  let denominator = 0
  for (let i = 0; i < n; i++) {
    const dx = i - meanX
    const dy = values[i] - meanY
    numerator += dx * dy
    denominator += dx * dx
  }

  return denominator > 0 ? numerator / denominator : 0
}

/**
 * Detect trend direction from values.
 * Uses linear regression slope relative to standard deviation.
 */
export function detectDirection(
  values: number[],
  threshold: number = 0.02,
): 'improving' | 'declining' | 'plateau' | 'volatile' {
  if (values.length < 3) return 'plateau'

  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length
  const stdDev = Math.sqrt(variance)

  // Volatile: high stdDev relative to mean
  if (mean > 0 && stdDev / mean > 0.5) return 'volatile'

  const slope = computeSlope(values)
  const absSlope = Math.abs(slope)
  const relSlope = mean > 0 ? absSlope / mean : absSlope

  if (relSlope < threshold) return 'plateau'
  return slope > 0 ? 'improving' : 'declining'
}

/**
 * Compute week-over-week comparison.
 */
export function computeWoW(current: number, previous: number): WeekOverWeek {
  const absoluteChange = current - previous
  const percentChange = previous > 0 ? (absoluteChange / previous) * 100 : 0
  const direction: 'up' | 'down' | 'flat' =
    percentChange > 5 ? 'up' :
    percentChange < -5 ? 'down' :
    'flat'
  return { metric: '', currentValue: current, previousValue: previous, absoluteChange, percentChange, direction }
}

/**
 * Compute weekly trends from the analytics store.
 * Returns per-metric trend analyses for the last N weeks.
 */
export function computeWeeklyTrends(
  store: AnalyticsStore,
  windowWeeks: number = 4,
): MetricTrend[] {
  const aggregates = store.getWeeklyAggregates(windowWeeks)
  if (aggregates.length === 0) return []

  const trends: MetricTrend[] = []

  // Study minutes trend
  const minutesValues = aggregates.map(a => a.totalStudyMinutes).reverse()
  trends.push({
    metric: 'weekly-study-minutes',
    values: minutesValues,
    direction: detectDirection(minutesValues),
    slope: computeSlope(minutesValues),
    mean: minutesValues.reduce((a, b) => a + b, 0) / minutesValues.length,
    stdDev: computeStdDev(minutesValues),
    windowDays: windowWeeks * 7,
    woW: minutesValues.length >= 2
      ? computeWoW(minutesValues[minutesValues.length - 1], minutesValues[minutesValues.length - 2])
      : undefined,
  })

  // Output days trend
  const outputValues = aggregates.map(a => a.outputDays).reverse()
  trends.push({
    metric: 'weekly-output-days',
    values: outputValues,
    direction: detectDirection(outputValues),
    slope: computeSlope(outputValues),
    mean: outputValues.reduce((a, b) => a + b, 0) / outputValues.length,
    stdDev: computeStdDev(outputValues),
    windowDays: windowWeeks * 7,
    woW: outputValues.length >= 2
      ? computeWoW(outputValues[outputValues.length - 1], outputValues[outputValues.length - 2])
      : undefined,
  })

  // Average mastery trend
  const masteryValues = aggregates.map(a => a.averageMastery).reverse()
  trends.push({
    metric: 'weekly-average-mastery',
    values: masteryValues,
    direction: detectDirection(masteryValues),
    slope: computeSlope(masteryValues),
    mean: masteryValues.reduce((a, b) => a + b, 0) / masteryValues.length,
    stdDev: computeStdDev(masteryValues),
    windowDays: windowWeeks * 7,
    woW: masteryValues.length >= 2
      ? computeWoW(masteryValues[masteryValues.length - 1], masteryValues[masteryValues.length - 2])
      : undefined,
  })

  return trends
}

/**
 * Compute per-skill weekly trends.
 */
export function computeSkillTrends(
  store: AnalyticsStore,
  windowWeeks: number = 4,
): MetricTrend[] {
  const trends: MetricTrend[] = []

  for (const skill of SKILLS) {
    const aggregates = store.getWeeklyAggregates(windowWeeks)
    if (aggregates.length === 0) continue

    const deltaValues = aggregates.map(a => a.skillsDelta[skill] ?? 0).reverse()

    trends.push({
      metric: `skill-${skill}-delta`,
      values: deltaValues,
      direction: detectDirection(deltaValues),
      slope: computeSlope(deltaValues),
      mean: deltaValues.reduce((a, b) => a + b, 0) / deltaValues.length,
      stdDev: computeStdDev(deltaValues),
      windowDays: windowWeeks * 7,
    })
  }

  return trends
}

function computeStdDev(values: number[]): number {
  if (values.length === 0) return 0
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length
  return Math.sqrt(variance)
}
