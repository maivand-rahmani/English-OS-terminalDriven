import { describe, it, expect } from 'vitest'

import {
  VALIDATION_THRESHOLDS,
  evaluateConfidence,
  isAboveThreshold,
  getEffectiveConfidence,
  hybridValidate,
} from '../../src/core/ai/confidence.js'

// evaluateConfidence

describe('evaluateConfidence', () => {
  it('returns passed=true when score is above the threshold', () => {
    const result = evaluateConfidence(0.75, 'rewrite', 'medium')
    expect(result.passed).toBe(true)
    expect(result.threshold).toBe(0.6)
  })

  it('returns passed=false when score is below the threshold', () => {
    const result = evaluateConfidence(0.4, 'rewrite', 'medium')
    expect(result.passed).toBe(false)
    expect(result.threshold).toBe(0.6)
  })

  it('returns different thresholds for different validation types', () => {
    const rewriteResult = evaluateConfidence(0.6, 'rewrite', 'medium')
    const grammarResult = evaluateConfidence(0.6, 'grammar', 'medium')

    expect(rewriteResult.threshold).toBe(0.6)
    expect(grammarResult.threshold).toBe(0.55)
    expect(rewriteResult.passed).toBe(true)
    expect(grammarResult.passed).toBe(true)
  })

  it('uses different confidence levels to affect the result', () => {
    const highResult = evaluateConfidence(0.7, 'generation', 'high')
    const mediumResult = evaluateConfidence(0.7, 'generation', 'medium')
    const lowResult = evaluateConfidence(0.7, 'generation', 'low')

    expect(highResult.threshold).toBe(0.7)
    expect(mediumResult.threshold).toBe(0.5)
    expect(lowResult.threshold).toBe(0.3)

    expect(highResult.passed).toBe(true)
    expect(mediumResult.passed).toBe(true)
    expect(lowResult.passed).toBe(true)
  })
})

// isAboveThreshold

describe('isAboveThreshold', () => {
  it('returns true for all levels when score is above 0.8', () => {
    expect(isAboveThreshold(0.9, 'high')).toBe(true)
    expect(isAboveThreshold(0.9, 'medium')).toBe(true)
    expect(isAboveThreshold(0.9, 'low')).toBe(true)
  })

  it('returns correct results for score 0.4 across levels', () => {
    expect(isAboveThreshold(0.4, 'high')).toBe(false)
    expect(isAboveThreshold(0.4, 'medium')).toBe(false)
    expect(isAboveThreshold(0.4, 'low')).toBe(true)
  })

  it('returns false for all levels when score is below 0.3', () => {
    expect(isAboveThreshold(0.25, 'high')).toBe(false)
    expect(isAboveThreshold(0.25, 'medium')).toBe(false)
    expect(isAboveThreshold(0.25, 'low')).toBe(false)
  })
})

// getEffectiveConfidence

describe('getEffectiveConfidence', () => {
  it('returns a high value when both inputs are high', () => {
    const result = getEffectiveConfidence(0.9, 0.9)
    expect(result).toBeCloseTo(0.9, 5)
  })

  it('computes weighted average for mixed values', () => {
    const result = getEffectiveConfidence(0.8, 0.5)
    expect(result).toBeCloseTo(0.68, 5)
  })

  it('clamps the result to the [0, 1] range', () => {
    const high = getEffectiveConfidence(1.5, 1.5)
    expect(high).toBe(1)

    const low = getEffectiveConfidence(-0.5, -0.5)
    expect(low).toBe(0)
  })

  it('returns zero when both inputs are zero', () => {
    const result = getEffectiveConfidence(0, 0)
    expect(result).toBe(0)
  })
})

// hybridValidate

describe('hybridValidate', () => {
  it('passes immediately via deterministic when score >= 0.7 (no AI needed)', () => {
    const result = hybridValidate(0.8, 0, 'rewrite', 'medium')
    expect(result.passed).toBe(true)
    expect(result.method).toBe('deterministic')
    expect(result.threshold).toBe(0)
  })

  it('falls back to AI when deterministic is low and AI confidence is high', () => {
    const result = hybridValidate(0.5, 0.9, 'rewrite', 'medium')
    expect(result.passed).toBe(true)
    expect(result.method).toBe('ai')
    expect(result.threshold).toBe(0.6)
  })

  it('fails when both deterministic and AI are below thresholds', () => {
    const result = hybridValidate(0.5, 0.3, 'rewrite', 'medium')
    expect(result.passed).toBe(false)
    expect(result.method).toBe('ai')
    expect(result.threshold).toBe(0.6)
  })

  it('returns method "none" when no validation source is available', () => {
    const result = hybridValidate(null, 0, 'grammar', 'high')
    expect(result.passed).toBe(false)
    expect(result.method).toBe('none')
    expect(result.threshold).toBe(0)
  })
})
