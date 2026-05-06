import type { Mistake } from '../schemas/progress.js'
import type { SkillTrack } from '../schemas/common.js'
import { isDue } from './intervals.js'

export interface DueItems {
  dueMistakes: Mistake[]
  dueCount: number
  byTrack: Record<SkillTrack, number>
}

const SKILL_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

/**
 * Select all mistakes that are currently due for review.
 * Groups due mistakes by track for display purposes.
 */
export function getDueItems(mistakes: Mistake[]): DueItems {
  const dueMistakes = mistakes.filter((m) => !m.resolved && isDue(m))

  const byTrack = {} as Record<SkillTrack, number>
  for (const track of SKILL_ORDER) {
    byTrack[track] = 0
  }
  for (const mistake of dueMistakes) {
    byTrack[mistake.track] = (byTrack[mistake.track] || 0) + 1
  }

  return {
    dueMistakes,
    dueCount: dueMistakes.length,
    byTrack,
  }
}

/**
 * Process review session results.
 * Resolved mistakes: marked as resolved = true.
 * Failed mistakes: date updated to now, so review clock resets.
 * Returns the updated mistakes array.
 */
export function processReviewResult(
  mistakes: Mistake[],
  resolvedIds: string[],
  failedIds: string[],
): Mistake[] {
  const resolvedSet = new Set(resolvedIds)
  const failedSet = new Set(failedIds)
  const now = new Date().toISOString()

  return mistakes.map((m) => {
    if (resolvedSet.has(m.id)) {
      return { ...m, resolved: true }
    }
    if (failedSet.has(m.id)) {
      return { ...m, date: now }
    }
    return m
  })
}
