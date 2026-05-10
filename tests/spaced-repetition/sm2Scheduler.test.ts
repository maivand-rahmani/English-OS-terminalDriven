import { describe, it, expect, beforeEach } from 'vitest'
import { SM2Scheduler, initSM2Scheduler, resetSM2Scheduler, getSM2Scheduler, hasSM2Scheduler } from '../../src/core/spaced-repetition/sm2Scheduler.js'

describe('SM2Scheduler', () => {
  let scheduler: SM2Scheduler

  beforeEach(() => {
    resetSM2Scheduler()
    scheduler = initSM2Scheduler()
  })

  it('starts empty', () => {
    expect(scheduler.getCardCount()).toBe(0)
    expect(scheduler.getAll()).toHaveLength(0)
  })

  it('initCard creates a card', () => {
    scheduler.initCard('grammar/tenses')
    expect(scheduler.has('grammar/tenses')).toBe(true)
    expect(scheduler.getCardCount()).toBe(1)
    const card = scheduler.get('grammar/tenses')
    expect(card?.ef).toBe(2.5)
    expect(card?.interval).toBe(0)
    expect(card?.repetitions).toBe(0)
  })

  it('initCard is idempotent', () => {
    scheduler.initCard('grammar/tenses')
    scheduler.initCard('grammar/tenses')
    expect(scheduler.getCardCount()).toBe(1)
  })

  it('recordReview creates card and applies grade', () => {
    const now = new Date('2026-05-10T10:00:00Z')
    const updated = scheduler.recordReview('grammar/tenses', 5, now)
    expect(updated.conceptId).toBe('grammar/tenses')
    expect(updated.repetitions).toBe(1)
    expect(updated.interval).toBe(1)
    expect(scheduler.getCardCount()).toBe(1)
  })

  it('recordReview updates existing card', () => {
    const now = new Date('2026-05-10T10:00:00Z')
    scheduler.recordReview('grammar/tenses', 5, now)
    const later = new Date('2026-05-11T10:00:00Z')
    const updated = scheduler.recordReview('grammar/tenses', 4, later)
    expect(updated.repetitions).toBe(2)
    expect(updated.interval).toBe(6)
  })

  it('getDueCards returns overdue cards', () => {
    const now = new Date('2026-05-10T10:00:00Z')
    // Review was 2 days ago with interval=1 (makes it due)
    scheduler.recordReview('grammar/tenses', 5, new Date('2026-05-08T10:00:00Z'))
    // Review was 1 minute ago — not due yet
    scheduler.recordReview('vocabulary/daily', 5, new Date('2026-05-10T09:59:00Z'))
    const due = scheduler.getDueCards(now)
    expect(due.length).toBeGreaterThanOrEqual(1)
  })

  it('getDueConcepts returns only concept IDs', () => {
    scheduler.recordReview('grammar/tenses', 5, new Date('2026-05-08T10:00:00Z'))
    scheduler.recordReview('vocabulary/daily', 3, new Date('2026-05-10T10:00:00Z'))
    const due = scheduler.getDueConcepts(new Date('2026-05-10T12:00:00Z'))
    expect(due).toContain('grammar/tenses')
  })

  it('getReviewQueue respects limit', () => {
    scheduler.recordReview('a', 5, new Date('2026-05-08T10:00:00Z'))
    scheduler.recordReview('b', 5, new Date('2026-05-08T10:00:00Z'))
    scheduler.recordReview('c', 5, new Date('2026-05-08T10:00:00Z'))
    const queue = scheduler.getReviewQueue(2, new Date('2026-05-10T10:00:00Z'))
    expect(queue).toHaveLength(2)
  })

  it('getTodayReviewCount returns count of due cards', () => {
    scheduler.recordReview('a', 5, new Date('2026-05-08T10:00:00Z'))
    scheduler.recordReview('b', 5, new Date('2026-05-10T10:00:00Z'))
    expect(scheduler.getTodayReviewCount(new Date('2026-05-10T12:00:00Z'))).toBeGreaterThanOrEqual(1)
  })
})

describe('Singleton', () => {
  beforeEach(() => resetSM2Scheduler())

  it('initSM2Scheduler creates instance', () => {
    const s = initSM2Scheduler()
    expect(s).toBeInstanceOf(SM2Scheduler)
    expect(hasSM2Scheduler()).toBe(true)
  })

  it('getSM2Scheduler returns same instance', () => {
    const s1 = initSM2Scheduler()
    const s2 = getSM2Scheduler()
    expect(s1).toBe(s2)
  })

  it('getSM2Scheduler throws if not initialized', () => {
    expect(() => getSM2Scheduler()).toThrow('SM2Scheduler')
  })

  it('resetSM2Scheduler clears instance', () => {
    initSM2Scheduler()
    expect(hasSM2Scheduler()).toBe(true)
    resetSM2Scheduler()
    expect(hasSM2Scheduler()).toBe(false)
  })
})
