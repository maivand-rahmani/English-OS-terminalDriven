import type { Mistake } from '../schemas/progress.js'

/**
 * Returns the number of days until a mistake of a given severity should be reviewed.
 * low: review every 7 days
 * medium: review every 3 days
 * high: review every 1 day
 */
export function getReviewInterval(severity: 'low' | 'medium' | 'high'): number {
  switch (severity) {
    case 'high': return 1
    case 'medium': return 3
    case 'low': return 7
  }
}

/**
 * Checks if a mistake is due for review based on its severity and creation date.
 * A mistake is "due" if its severity-appropriate interval has elapsed since creation.
 */
export function isDue(mistake: Mistake): boolean {
  const interval = getReviewInterval(mistake.severity)
  const mistakeDate = new Date(mistake.date).getTime()
  const elapsed = Date.now() - mistakeDate
  const intervalMs = interval * 24 * 60 * 60 * 1000
  return elapsed >= intervalMs
}

/**
 * Returns the date when a mistake will become due for review.
 */
export function getNextReviewDate(mistake: Mistake): Date {
  const interval = getReviewInterval(mistake.severity)
  const mistakeDate = new Date(mistake.date)
  const nextDate = new Date(mistakeDate)
  nextDate.setDate(nextDate.getDate() + interval)
  return nextDate
}