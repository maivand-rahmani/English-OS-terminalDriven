import { describe, it, expect } from 'vitest'
import { getReviewInterval, isDue, getNextReviewDate } from '../../src/core/review/intervals.js'
import type { Mistake } from '../../src/core/schemas/progress.js'

function makeMistake(overrides?: Partial<Mistake>): Mistake {
  return {
    id: 'm1',
    date: new Date().toISOString(),
    track: 'grammar',
    level: 'B1',
    original: 'test',
    correction: 'test fixed',
    explanation: 'example',
    patternTags: [],
    severity: 'medium',
    resolved: false,
    ...overrides,
  }
}

describe('getReviewInterval', () => {
  it('returns 1 day for high severity', () => {
    expect(getReviewInterval('high')).toBe(1)
  })
  it('returns 3 days for medium severity', () => {
    expect(getReviewInterval('medium')).toBe(3)
  })
  it('returns 7 days for low severity', () => {
    expect(getReviewInterval('low')).toBe(7)
  })
})

describe('isDue', () => {
  it('returns true for high severity mistake from 2 days ago', () => {
    const m = makeMistake({
      severity: 'high',
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    })
    expect(isDue(m)).toBe(true)
  })
  it('returns false for low severity mistake from 3 days ago', () => {
    const m = makeMistake({
      severity: 'low',
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    })
    expect(isDue(m)).toBe(false)
  })
  it('returns true for low severity mistake from 8 days ago', () => {
    const m = makeMistake({
      severity: 'low',
      date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    })
    expect(isDue(m)).toBe(true)
  })
  it('returns false for very recent mistake (high severity, 1 hour ago)', () => {
    const m = makeMistake({
      severity: 'high',
      date: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    })
    expect(isDue(m)).toBe(false)
  })
  it('returns false for very recent mistake (low severity, 1 hour ago)', () => {
    const m = makeMistake({
      severity: 'low',
      date: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    })
    expect(isDue(m)).toBe(false)
  })
})

describe('getNextReviewDate', () => {
  it('returns future date for high severity mistake (1 day out)', () => {
    const m = makeMistake({ severity: 'high' })
    const next = getNextReviewDate(m)
    const now = new Date()
    const diffDays = (next.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
    expect(diffDays).toBeGreaterThan(0.9)
    expect(diffDays).toBeLessThan(1.1)
  })
  it('returns future date for medium severity mistake (3 days out)', () => {
    const m = makeMistake({ severity: 'medium' })
    const next = getNextReviewDate(m)
    const now = new Date()
    const diffDays = (next.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
    expect(diffDays).toBeGreaterThan(2.9)
    expect(diffDays).toBeLessThan(3.1)
  })
  it('returns future date for low severity mistake (7 days out)', () => {
    const m = makeMistake({ severity: 'low' })
    const next = getNextReviewDate(m)
    const now = new Date()
    const diffDays = (next.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
    expect(diffDays).toBeGreaterThan(6.9)
    expect(diffDays).toBeLessThan(7.1)
  })
})