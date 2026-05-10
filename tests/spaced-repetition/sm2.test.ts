import { describe, it, expect } from 'vitest'
import {
  initSM2Card,
  gradeRecall,
  isSM2Due,
  getNextReviewDate,
  predictRetention,
  getForgettingRisk,
} from '../../src/core/spaced-repetition/sm2.js'
import type { SM2Card } from '../../src/core/spaced-repetition/sm2.js'

const NOW = new Date('2026-05-10T10:00:00Z')

describe('initSM2Card', () => {
  it('creates card with defaults', () => {
    const card = initSM2Card('abc-123')

    expect(card.conceptId).toBe('abc-123')
    expect(card.ef).toBe(2.5)
    expect(card.interval).toBe(0)
    expect(card.repetitions).toBe(0)
    expect(card.lastReviewAt).toBeNull()
    expect(card.lastQuality).toBeNull()

    // nextReviewAt must be a valid ISO date string
    const parsed = new Date(card.nextReviewAt)
    expect(Number.isNaN(parsed.getTime())).toBe(false)
  })
})

describe('gradeRecall', () => {
  it('quality 5 (perfect) first review', () => {
    const card = initSM2Card('test')
    const result = gradeRecall(card, 5, NOW)

    expect(result.ef).toBeCloseTo(2.6, 10)
    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(1)
    expect(result.lastQuality).toBe(5)
    expect(result.lastReviewAt).toBe('2026-05-10T10:00:00.000Z')
    expect(result.nextReviewAt).toBe('2026-05-11T10:00:00.000Z')
  })

  it('quality 5 (perfect) second review', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.6,
      interval: 1,
      repetitions: 1,
      nextReviewAt: '2026-05-11T10:00:00.000Z',
      lastReviewAt: '2026-05-10T10:00:00.000Z',
      lastQuality: 5,
    }
    const result = gradeRecall(card, 5, NOW)

    expect(result.ef).toBeCloseTo(2.7, 10)
    expect(result.interval).toBe(6)
    expect(result.repetitions).toBe(2)
    expect(result.lastQuality).toBe(5)
    expect(result.nextReviewAt).toBe('2026-05-16T10:00:00.000Z')
  })

  it('quality 5 (perfect) third review', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.7,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2026-05-16T10:00:00.000Z',
      lastReviewAt: '2026-05-10T10:00:00.000Z',
      lastQuality: 5,
    }
    const result = gradeRecall(card, 5, NOW)

    // ceil(6 * 2.7) = ceil(16.2) = 17
    expect(result.ef).toBeCloseTo(2.8, 10)
    expect(result.interval).toBe(17)
    expect(result.repetitions).toBe(3)
    expect(result.lastQuality).toBe(5)
    expect(result.nextReviewAt).toBe('2026-05-27T10:00:00.000Z')
  })

  it('quality 0 (blackout) resets', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 30,
      repetitions: 10,
      nextReviewAt: '2026-06-09T10:00:00.000Z',
      lastReviewAt: '2026-05-10T10:00:00.000Z',
      lastQuality: 5,
    }
    const result = gradeRecall(card, 0, NOW)

    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(0)

    // EF' = 2.5 + 0.1 - (5-0)*(0.08 + (5-0)*0.02)
    //     = 2.6 - 5*0.18
    //     = 2.6 - 0.9
    //     = 1.7
    expect(result.ef).toBeCloseTo(1.7, 10)
    expect(result.lastQuality).toBe(0)
    expect(result.nextReviewAt).toBe('2026-05-11T10:00:00.000Z')
  })

  it('quality 2 (wrong, below 3) resets', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 30,
      repetitions: 10,
      nextReviewAt: '2026-06-09T10:00:00.000Z',
      lastReviewAt: '2026-05-10T10:00:00.000Z',
      lastQuality: 5,
    }
    const result = gradeRecall(card, 2, NOW)

    // Same reset behavior as q=0 for reps/interval
    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(0)

    // EF' = 2.5 + 0.1 - (5-2)*(0.08 + (5-2)*0.02)
    //     = 2.6 - 3*(0.08 + 0.06)
    //     = 2.6 - 3*0.14
    //     = 2.6 - 0.42
    //     = 2.18
    expect(result.ef).toBeCloseTo(2.18, 10)
    expect(result.lastQuality).toBe(2)
  })

  it('quality 3 (correct with difficulty)', () => {
    const card = initSM2Card('test')
    const result = gradeRecall(card, 3, NOW)

    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(1)

    // EF' = 2.5 + 0.1 - (5-3)*(0.08 + (5-3)*0.02)
    //     = 2.6 - 2*(0.08 + 0.04)
    //     = 2.6 - 2*0.12
    //     = 2.6 - 0.24
    //     = 2.36
    expect(result.ef).toBeCloseTo(2.36, 10)
    expect(result.lastQuality).toBe(3)
  })

  it('quality 4 (correct after hesitation)', () => {
    const card = initSM2Card('test')
    const result = gradeRecall(card, 4, NOW)

    expect(result.interval).toBe(1)
    expect(result.repetitions).toBe(1)

    // EF' = 2.5 + 0.1 - (5-4)*(0.08 + (5-4)*0.02)
    //     = 2.6 - 1*(0.08 + 0.02)
    //     = 2.6 - 0.10
    //     = 2.5
    expect(result.ef).toBeCloseTo(2.5, 10)
    expect(result.lastQuality).toBe(4)
  })

  it('is immutable — does not mutate input', () => {
    const card = initSM2Card('test')
    const snapshot = { ...card }

    gradeRecall(card, 5, NOW)

    expect(card).toEqual(snapshot)
  })

  it('defaults now to new Date() when omitted', () => {
    const before = new Date()
    const card = initSM2Card('test')
    const result = gradeRecall(card, 5)
    const after = new Date()

    // lastReviewAt should be set to current time (between before and after)
    const reviewTime = new Date(result.lastReviewAt!).getTime()
    expect(reviewTime).toBeGreaterThanOrEqual(before.getTime())
    expect(reviewTime).toBeLessThanOrEqual(after.getTime())
  })
})

describe('isSM2Due', () => {
  it('returns true after interval passes', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 1,
      repetitions: 1,
      nextReviewAt: '2026-05-08T10:00:00.000Z',
      lastReviewAt: '2026-05-07T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(isSM2Due(card, NOW)).toBe(true)
  })

  it('returns true when now exactly equals nextReviewAt', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 3,
      repetitions: 1,
      nextReviewAt: '2026-05-10T10:00:00.000Z',
      lastReviewAt: '2026-05-07T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(isSM2Due(card, NOW)).toBe(true)
  })

  it('returns false before interval passes', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 5,
      repetitions: 1,
      nextReviewAt: '2026-05-15T10:00:00.000Z',
      lastReviewAt: '2026-05-10T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(isSM2Due(card, NOW)).toBe(false)
  })

  it('defaults now to new Date() when omitted', () => {
    const past = new Date('2000-01-01T00:00:00Z')
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 1,
      repetitions: 1,
      nextReviewAt: past.toISOString(),
      lastReviewAt: '1999-12-31T00:00:00.000Z',
      lastQuality: 5,
    }

    // Without passing now, it uses the current real time — should be due
    expect(isSM2Due(card)).toBe(true)
  })
})

describe('getNextReviewDate', () => {
  it('returns Date from nextReviewAt', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2026-05-16T10:00:00.000Z',
      lastReviewAt: '2026-05-10T10:00:00.000Z',
      lastQuality: 5,
    }

    const date = getNextReviewDate(card)
    expect(date).toBeInstanceOf(Date)
    expect(date.toISOString()).toBe('2026-05-16T10:00:00.000Z')
  })
})

describe('predictRetention', () => {
  const card: SM2Card = {
    conceptId: 'test',
    ef: 2.5,
    interval: 10,
    repetitions: 3,
    nextReviewAt: '2026-05-20T10:00:00.000Z',
    lastReviewAt: '2026-05-10T10:00:00.000Z',
    lastQuality: 5,
  }

  it('at 0 hours returns 1.0', () => {
    expect(predictRetention(card, 0)).toBe(1.0)
  })

  it('at interval hours returns e^-1 ≈ 0.368', () => {
    // elapsed = 10 * 24 = 240 hours
    // retention = e^(-240 / (10 * 24)) = e^(-1)
    const result = predictRetention(card, 240)
    expect(result).toBeCloseTo(Math.exp(-1), 5)
  })

  it('at half interval hours returns e^-0.5 ≈ 0.607', () => {
    const result = predictRetention(card, 120)
    expect(result).toBeCloseTo(Math.exp(-0.5), 5)
  })

  it('approaches 0 as elapsed hours grow large', () => {
    const result = predictRetention(card, 10_000)
    expect(result).toBeLessThan(0.001)
    expect(result).toBeGreaterThan(0)
  })
})

describe('getForgettingRisk', () => {
  it('overdue by >50% returns high', () => {
    // interval=6 → interval*24 = 144 hours
    // lastReview 10 days (240 hours) before now
    // elapsed_fraction = 240/144 ≈ 1.667 > 1.5 → high
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2026-05-06T10:00:00.000Z',
      lastReviewAt: '2026-04-30T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(getForgettingRisk(card, NOW)).toBe('high')
  })

  it('just overdue returns medium', () => {
    // interval=6 → interval*24 = 144 hours
    // lastReview 7 days (168 hours) before now
    // elapsed_fraction = 168/144 ≈ 1.167 → > 1.0 but < 1.5 → medium
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2026-05-08T10:00:00.000Z',
      lastReviewAt: '2026-05-03T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(getForgettingRisk(card, NOW)).toBe('medium')
  })

  it('within interval returns low', () => {
    // interval=6 → interval*24 = 144 hours
    // lastReview 2 days (48 hours) before now
    // elapsed_fraction = 48/144 ≈ 0.333 → <= 0.5 → low
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2026-05-15T10:00:00.000Z',
      lastReviewAt: '2026-05-08T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(getForgettingRisk(card, NOW)).toBe('low')
  })

  it('unreviewed card returns low', () => {
    const card = initSM2Card('test')

    expect(getForgettingRisk(card, NOW)).toBe('low')
  })

  it('exact halfway point (>0.5 but <=1.0) returns low', () => {
    // interval=6 → interval*24 = 144 hours
    // lastReview 4 days (96 hours) before now
    // elapsed_fraction = 96/144 ≈ 0.667 → > 0.5 → low
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2026-05-14T10:00:00.000Z',
      lastReviewAt: '2026-05-06T10:00:00.000Z',
      lastQuality: 5,
    }

    expect(getForgettingRisk(card, NOW)).toBe('low')
  })

  it('defaults now to new Date() when omitted', () => {
    const card: SM2Card = {
      conceptId: 'test',
      ef: 2.5,
      interval: 6,
      repetitions: 2,
      nextReviewAt: '2000-01-01T00:00:00.000Z',
      lastReviewAt: '1999-12-01T00:00:00.000Z',
      lastQuality: 5,
    }

    // Heavily overdue — should be high regardless of when "now" is
    expect(getForgettingRisk(card)).toBe('high')
  })
})
