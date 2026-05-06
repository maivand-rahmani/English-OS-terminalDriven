import { describe, it, expect } from 'vitest'
import { getDueItems, processReviewResult } from '../../src/core/review/scheduler.js'
import type { Mistake } from '../../src/core/schemas/progress.js'

function makeMistake(overrides?: Partial<Mistake>): Mistake {
  return {
    id: 'm1',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    track: 'grammar',
    level: 'B1',
    original: 'test',
    correction: 'test fixed',
    explanation: 'example',
    patternTags: ['test-pattern'],
    severity: 'high',
    resolved: false,
    ...overrides,
  }
}

describe('getDueItems', () => {
  it('returns only unresolved mistakes where isDue() is true', () => {
    const dueMistake = makeMistake({ id: 'due-1', severity: 'high' }) // 2 days ago, high = 1 day interval → due
    const notDue = makeMistake({
      id: 'not-due',
      severity: 'low',
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    }) // 2 days ago, low = 7 day interval → not due
    const result = getDueItems([dueMistake, notDue])
    expect(result.dueCount).toBe(1)
    expect(result.dueMistakes[0].id).toBe('due-1')
  })

  it('does not return resolved mistakes', () => {
    const resolved = makeMistake({ id: 'resolved', severity: 'high', resolved: true })
    const result = getDueItems([resolved])
    expect(result.dueCount).toBe(0)
  })

  it('groups by track correctly', () => {
    const grammar = makeMistake({ id: 'g1', track: 'grammar', severity: 'high' })
    const speaking = makeMistake({ id: 's1', track: 'speaking', severity: 'high' })
    const result = getDueItems([grammar, speaking])
    expect(result.byTrack.grammar).toBe(1)
    expect(result.byTrack.speaking).toBe(1)
  })

  it('returns empty when no mistakes are due', () => {
    const notDue = makeMistake({
      severity: 'low',
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    })
    const result = getDueItems([notDue])
    expect(result.dueCount).toBe(0)
    expect(result.dueMistakes).toEqual([])
  })

  it('includes all tracks in byTrack even when empty', () => {
    const result = getDueItems([])
    expect(result.byTrack.grammar).toBe(0)
    expect(result.byTrack.vocabulary).toBe(0)
    expect(result.byTrack.listening).toBe(0)
    expect(result.byTrack.speaking).toBe(0)
    expect(result.byTrack.writing).toBe(0)
  })
})

describe('processReviewResult', () => {
  it('marks resolved mistakes as resolved', () => {
    const m = makeMistake({ id: 'm1' })
    const result = processReviewResult([m], ['m1'], [])
    expect(result[0].resolved).toBe(true)
  })

  it('resets date for failed mistakes', () => {
    const m = makeMistake({ id: 'm1', date: '2022-01-01T00:00:00.000Z' })
    const result = processReviewResult([m], [], ['m1'])
    expect(result[0].date).not.toBe('2022-01-01T00:00:00.000Z')
    // Should now be today's date (approximately)
    const now = new Date()
    const resultDate = new Date(result[0].date)
    expect(resultDate.getFullYear()).toBe(now.getFullYear())
    expect(resultDate.getMonth()).toBe(now.getMonth())
    expect(resultDate.getDate()).toBe(now.getDate())
  })

  it('leaves unaffected mistakes unchanged', () => {
    const m = makeMistake({ id: 'm1', resolved: false })
    const result = processReviewResult([m], [], [])
    expect(result[0].resolved).toBe(false)
  })

  it('handles multiple resolved and failed mistakes', () => {
    const m1 = makeMistake({ id: 'm1' })
    const m2 = makeMistake({ id: 'm2' })
    const m3 = makeMistake({ id: 'm3' })
    const result = processReviewResult([m1, m2, m3], ['m1', 'm2'], ['m3'])
    expect(result[0].resolved).toBe(true)
    expect(result[1].resolved).toBe(true)
    expect(result[2].date).not.toBe(m3.date)
  })

  it('does not mutate original mistakes array', () => {
    const original = makeMistake({ id: 'm1', resolved: false })
    processReviewResult([original], ['m1'], [])
    expect(original.resolved).toBe(false)
  })
})