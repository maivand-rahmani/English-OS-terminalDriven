import { nanoid } from 'nanoid'
import type { Mistake } from '../schemas/progress.js'
import type { SkillTrack } from '../schemas/common.js'
import type { CefrLevel } from '../schemas/common.js'

export function createMistake(data: {
  track: SkillTrack
  level: CefrLevel
  original: string
  correction: string
  explanation: string
  topicId?: string
  patternTags?: string[]
  severity?: 'low' | 'medium' | 'high'
}): Mistake {
  return {
    id: nanoid(),
    date: new Date().toISOString(),
    track: data.track,
    level: data.level,
    topicId: data.topicId,
    original: data.original,
    correction: data.correction,
    explanation: data.explanation,
    patternTags: data.patternTags ?? [],
    severity: data.severity ?? 'medium',
    resolved: false,
  }
}

export function resolveMistake(mistake: Mistake): Mistake {
  return { ...mistake, resolved: true }
}

export function getUnresolvedMistakes(mistakes: Mistake[]): Mistake[] {
  return mistakes.filter((m) => !m.resolved)
}

export function getDueMistakes(mistakes: Mistake[], maxAgeDays = 7): Mistake[] {
  const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000
  return mistakes.filter((m) => {
    if (m.resolved) return false
    const mistakeDate = new Date(m.date).getTime()
    return mistakeDate >= cutoff
  })
}

export function getMistakePatterns(
  mistakes: Mistake[],
): Array<{ pattern: string; count: number; examples: Mistake[] }> {
  const grouped = new Map<string, Mistake[]>()

  for (const mistake of mistakes) {
    if (mistake.resolved) continue
    for (const tag of mistake.patternTags) {
      const existing = grouped.get(tag) ?? []
      existing.push(mistake)
      grouped.set(tag, existing)
    }
  }

  return Array.from(grouped.entries())
    .map(([pattern, examples]) => ({ pattern, count: examples.length, examples }))
    .sort((a, b) => b.count - a.count)
}

export function getMistakesByTrack(mistakes: Mistake[], track: SkillTrack): Mistake[] {
  return mistakes.filter((m) => m.track === track && !m.resolved)
}

export function countMistakesByTrack(mistakes: Mistake[]): Record<SkillTrack, number> {
  const tracks: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
  const result = {} as Record<SkillTrack, number>
  for (const track of tracks) {
    result[track] = mistakes.filter((m) => m.track === track && !m.resolved).length
  }
  return result
}
