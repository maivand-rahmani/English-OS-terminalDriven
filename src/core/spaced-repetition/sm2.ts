/**
 * SM-2 Spaced Repetition Algorithm
 *
 * Pure algorithmic core — no side effects, no state, no persistence.
 * Based on the SuperMemo SM-2 algorithm by Piotr Wozniak.
 *
 * @module sm2
 */

export type QualityGrade = 0 | 1 | 2 | 3 | 4 | 5

export interface SM2Card {
  conceptId: string
  /** Ease factor — default 2.5, minimum 1.3 */
  ef: number
  /** Days until next review */
  interval: number
  /** Successful recall count (resets on q < 3) */
  repetitions: number
  /** ISO datetime of next scheduled review */
  nextReviewAt: string
  /** ISO datetime of most recent review (null if never reviewed) */
  lastReviewAt: string | null
  /** Quality grade from most recent review (null if never reviewed) */
  lastQuality: QualityGrade | null
}

/**
 * Creates a new SM2Card with default values.
 *
 * @param conceptId - Unique identifier for the concept this card tests
 * @returns A new card ready for first review
 */
export function initSM2Card(conceptId: string): SM2Card {
  return {
    conceptId,
    ef: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewAt: null,
    lastQuality: null,
  }
}

/**
 * Applies a recall grade to a card using the SM-2 algorithm.
 *
 * Returns a **new** SM2Card — the input is never mutated.
 *
 * Algorithm:
 * - If q >= 3 (correct recall):
 *   - repetition 0 → interval = 1 day
 *   - repetition 1 → interval = 6 days
 *   - repetition 2+ → interval = ceil(previous_interval × EF)
 *   - repetitions += 1
 * - If q < 3 (incorrect recall):
 *   - interval = 1 day
 *   - repetitions = 0 (reset)
 * - Ease factor update (applied regardless):
 *   EF' = EF + 0.1 - (5 - q) × (0.08 + (5 - q) × 0.02)
 *   EF' = max(1.3, EF')
 *
 * @param card - Current card state (not mutated)
 * @param quality - Quality of recall (0 = blackout … 5 = perfect)
 * @param now - Optional reference date (defaults to new Date())
 * @returns A new SM2Card with updated scheduling values
 */
export function gradeRecall(
  card: SM2Card,
  quality: QualityGrade,
  now?: Date,
): SM2Card {
  const nowDate = now ?? new Date()
  let { ef, interval, repetitions } = card

  if (quality >= 3) {
    // Correct recall
    if (repetitions === 0) {
      interval = 1
    } else if (repetitions === 1) {
      interval = 6
    } else {
      interval = Math.ceil(interval * ef)
    }
    repetitions += 1
  } else {
    // Incorrect recall — reset
    interval = 1
    repetitions = 0
  }

  // Ease factor update (from the SM-2 algorithm)
  ef = ef + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
  ef = Math.max(1.3, ef)

  const nextReviewDate = new Date(nowDate)
  nextReviewDate.setDate(nextReviewDate.getDate() + interval)

  return {
    conceptId: card.conceptId,
    ef,
    interval,
    repetitions,
    nextReviewAt: nextReviewDate.toISOString(),
    lastReviewAt: nowDate.toISOString(),
    lastQuality: quality,
  }
}

/**
 * Checks whether a card is due for review at the given time.
 *
 * @param card - Card to check
 * @param now - Optional reference date (defaults to new Date())
 * @returns true if now >= nextReviewAt
 */
export function isSM2Due(card: SM2Card, now?: Date): boolean {
  const nowDate = now ?? new Date()
  return nowDate >= new Date(card.nextReviewAt)
}

/**
 * Returns the next scheduled review date for a card.
 *
 * @param card - Card to inspect
 * @returns The nextReviewAt date
 */
export function getNextReviewDate(card: SM2Card): Date {
  return new Date(card.nextReviewAt)
}

/**
 * Predicts the probability of successful recall at a given number of hours
 * after the last review, using an exponential forgetting curve.
 *
 * retention = exp(-elapsedHours / (interval × 24))
 *
 * @param card - Card to evaluate
 * @param elapsedHours - Hours since last review
 * @returns Predicted probability of recall (0–1)
 */
export function predictRetention(
  card: SM2Card,
  elapsedHours: number,
): number {
  return Math.exp(-elapsedHours / (card.interval * 24))
}

/**
 * Categorises forgetting risk based on how overdue a card is relative to
 * its scheduled interval.
 *
 * @param card - Card to evaluate
 * @param now - Optional reference date (defaults to new Date())
 * @returns Risk category: 'high' | 'medium' | 'low'
 */
export function getForgettingRisk(
  card: SM2Card,
  now?: Date,
): 'high' | 'medium' | 'low' {
  if (card.interval === 0) {
    // Not yet reviewed — no data to assess
    return 'low'
  }

  const nowDate = now ?? new Date()

  if (card.lastReviewAt === null) {
    return 'low'
  }

  const hoursSinceReview =
    (nowDate.getTime() - new Date(card.lastReviewAt).getTime()) /
    (1000 * 60 * 60)
  const elapsedFraction = hoursSinceReview / (card.interval * 24)

  if (elapsedFraction > 1.5) {
    return 'high'
  }
  if (elapsedFraction > 1.0) {
    return 'medium'
  }
  if (elapsedFraction > 0.5) {
    return 'low'
  }
  return 'low'
}
