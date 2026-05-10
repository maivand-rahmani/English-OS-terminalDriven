import { describe, it, expect } from 'vitest'
import {
  damerauLevenshteinDistance,
  fuzzyMatch,
  findBestMatch,
  isTypo,
} from '../../src/core/ai/typoTolerance.js'

describe('damerauLevenshteinDistance', () => {
  it('returns 0 for identical strings', () => {
    expect(damerauLevenshteinDistance('hello', 'hello')).toBe(0)
  })

  it('returns 1 for single character substitution', () => {
    expect(damerauLevenshteinDistance('cat', 'car')).toBe(1)
  })

  it('returns 1 for adjacent character transposition', () => {
    expect(damerauLevenshteinDistance('ab', 'ba')).toBe(1)
  })

  it('returns 1 for single character deletion', () => {
    expect(damerauLevenshteinDistance('cats', 'cat')).toBe(1)
  })

  it('returns 1 for single character insertion', () => {
    expect(damerauLevenshteinDistance('cat', 'cats')).toBe(1)
  })

  it('returns full length for completely different strings', () => {
    expect(damerauLevenshteinDistance('abc', 'xyz')).toBe(3)
  })

  it('handles empty string inputs', () => {
    expect(damerauLevenshteinDistance('', 'abc')).toBe(3)
    expect(damerauLevenshteinDistance('abc', '')).toBe(3)
    expect(damerauLevenshteinDistance('', '')).toBe(0)
  })

  it('normalizes case before comparison', () => {
    expect(damerauLevenshteinDistance('Hello', 'hello')).toBe(0)
  })
})

describe('fuzzyMatch', () => {
  it('returns true for exact match', () => {
    expect(fuzzyMatch('hello', 'hello')).toBe(true)
  })

  it('returns true for minor typo within default threshold', () => {
    expect(fuzzyMatch('helo', 'hello')).toBe(true)
  })

  it('returns false for major difference beyond threshold', () => {
    expect(fuzzyMatch('xyz', 'hello')).toBe(false)
  })

  it('respects custom threshold override', () => {
    // Default threshold 0.25 passes this (0.2 <= 0.25)
    expect(fuzzyMatch('helo', 'hello')).toBe(true)
    // Strict threshold 0.1 rejects it (0.2 > 0.1)
    expect(fuzzyMatch('helo', 'hello', 0.1)).toBe(false)
  })
})

describe('findBestMatch', () => {
  it('returns best matching candidate from list', () => {
    const result = findBestMatch('helo', ['hello', 'world', 'help'])
    expect(result).not.toBeNull()
    expect(result!.best).toBe('hello')
  })

  it('returns null for empty candidates array', () => {
    const result = findBestMatch('hello', [])
    expect(result).toBeNull()
  })

  it('handles single candidate', () => {
    const result = findBestMatch('helo', ['hello'])
    expect(result).not.toBeNull()
    expect(result!.best).toBe('hello')
    expect(result!.score).toBeGreaterThan(0)
  })

  it('picks exact match with score of 1', () => {
    const result = findBestMatch('hello', ['hello', 'world'])
    expect(result).not.toBeNull()
    expect(result!.best).toBe('hello')
    expect(result!.score).toBe(1)
  })
})

describe('isTypo', () => {
  it('returns false for exact match', () => {
    expect(isTypo('hello', 'hello')).toBe(false)
  })

  it('returns true for minor typo where strings differ but are fuzzy-equal', () => {
    expect(isTypo('helo', 'hello')).toBe(true)
  })

  it('returns false for completely different strings', () => {
    expect(isTypo('xyz', 'hello')).toBe(false)
  })
})
