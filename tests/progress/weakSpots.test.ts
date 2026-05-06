import { describe, it, expect } from 'vitest'
import { findWeakestSkill, findWeakSpots } from '../../src/core/progress/weakSpots.js'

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