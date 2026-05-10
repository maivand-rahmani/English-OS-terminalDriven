/**
 * Confidence thresholds and hybrid validation logic for AI-powered English learning.
 *
 * Provides constants and utilities for evaluating confidence scores across
 * different validation types (rewrite, translation, grammar, similarity, generation).
 */

/**
 * Confidence thresholds for each validation type and level.
 *
 * Each type defines three levels:
 * - `high`:   Strong confidence — suitable for graded assessments
 * - `medium`: Moderate confidence — suitable for general feedback
 * - `low`:    Minimal confidence — suitable for soft hints
 */
export const VALIDATION_THRESHOLDS = {
  rewrite: { high: 0.8, medium: 0.6, low: 0.4 },
  translation: { high: 0.85, medium: 0.65, low: 0.45 },
  grammar: { high: 0.75, medium: 0.55, low: 0.35 },
  similarity: { high: 0.8, medium: 0.6, low: 0.4 },
  generation: { high: 0.7, medium: 0.5, low: 0.3 },
} as const

export type ValidationType = keyof typeof VALIDATION_THRESHOLDS
export type ConfidenceLevel = 'high' | 'medium' | 'low'

function clamp(value: number): number {
  if (value < 0) return 0
  if (value > 1) return 1
  return value
}

/**
 * Evaluate a score against the threshold for a given validation type and level.
 *
 * @param score  The confidence score to evaluate (expected 0–1).
 * @param type   The validation type that determines which threshold table to use.
 * @param level  The confidence level tier (default `'medium'`).
 * @returns      An object with `passed` (score >= threshold) and the `threshold` used.
 */
export function evaluateConfidence(
  score: number,
  type: ValidationType,
  level: ConfidenceLevel = 'medium',
): { passed: boolean; threshold: number } {
  const threshold = VALIDATION_THRESHOLDS[type][level]
  return { passed: score >= threshold, threshold }
}

/**
 * Check whether a score is above a named threshold level.
 *
 * Uses hardcoded cut-offs:
 * - `high`   → score >= 0.8
 * - `medium` → score >= 0.5
 * - `low`    → score >= 0.3
 *
 * The score is clamped to [0, 1] before the comparison.
 *
 * @param score     Score to test (clamped internally).
 * @param threshold The named threshold tier.
 */
export function isAboveThreshold(score: number, threshold: ConfidenceLevel): boolean {
  const clamped = clamp(score)
  switch (threshold) {
    case 'high':
      return clamped >= 0.8
    case 'medium':
      return clamped >= 0.5
    case 'low':
      return clamped >= 0.3
  }
}

/**
 * Combine AI confidence with a deterministic validation score using a weighted average.
 *
 * - AI weight:   0.6
 * - Deterministic weight: 0.4
 *
 * The result is clamped to [0, 1].
 *
 * @param aiConfidence       The AI-derived confidence score.
 * @param deterministicScore The rule-based / deterministic score.
 * @returns                  The weighted effective confidence.
 */
export function getEffectiveConfidence(aiConfidence: number, deterministicScore: number): number {
  return clamp(aiConfidence * 0.6 + deterministicScore * 0.4)
}

/**
 * Hybrid validator that tries deterministic checks first and falls back to AI confidence.
 *
 * Decision order:
 * 1. If `deterministicScore` is not `null` and >= 0.7 → immediate deterministic pass.
 * 2. If `aiConfidence` > 0 → evaluate against the type-specific threshold.
 * 3. Otherwise → no validation available.
 *
 * @param deterministicScore  Score from a deterministic / rule-based check (may be null).
 * @param aiConfidence        AI-derived confidence score (0 if unavailable).
 * @param type                Validation type for threshold lookup.
 * @param level               Confidence level tier (default `'medium'`).
 * @returns                   Result with `passed` boolean, the `method` used, and the `threshold`.
 */
export function hybridValidate(
  deterministicScore: number | null,
  aiConfidence: number,
  type: ValidationType,
  level: ConfidenceLevel = 'medium',
): { passed: boolean; method: 'deterministic' | 'ai' | 'none'; threshold: number } {
  // 1. Deterministic fast-path
  if (deterministicScore !== null && deterministicScore >= 0.7) {
    return { passed: true, method: 'deterministic', threshold: 0 }
  }

  // 2. AI fallback
  if (aiConfidence > 0) {
    const { passed, threshold } = evaluateConfidence(aiConfidence, type, level)
    return { passed, method: 'ai', threshold }
  }

  // 3. Nothing available
  return { passed: false, method: 'none', threshold: 0 }
}
