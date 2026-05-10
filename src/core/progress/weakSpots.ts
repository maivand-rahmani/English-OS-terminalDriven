import type { SkillTrack } from '../schemas/common.js'
import type { ConceptHeatmap } from '../analytics/heatmap.js'
import type { AnalyticsStore } from '../analytics/analyticsStore.js'

const SKILL_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

export function findWeakestSkill(
  skillScores: Record<SkillTrack, number>
): { skill: SkillTrack; score: number } {
  let weakest: SkillTrack = 'grammar'
  let minScore = skillScores['grammar']

  for (const skill of SKILL_ORDER) {
    if (skillScores[skill] < minScore) {
      minScore = skillScores[skill]
      weakest = skill
    }
  }

  return { skill: weakest, score: minScore }
}

export function findWeakSpots(
  skillScores: Record<SkillTrack, number>,
  threshold = 30
): Array<{ skill: SkillTrack; score: number }> {
  return SKILL_ORDER
    .filter((skill) => skillScores[skill] < threshold)
    .map((skill) => ({ skill, score: skillScores[skill] }))
    .sort((a, b) => {
      const scoreDiff = a.score - b.score
      if (scoreDiff !== 0) return scoreDiff
      return SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill)
    })
}

// ── Analytics-aware weak spot detection ──

export function findWeakConcepts(
  heatmap: ConceptHeatmap,
  threshold: number = 0.3,
): Array<{ conceptId: string; mastery: number; skill: string }> {
  const weak: Array<{ conceptId: string; mastery: number; skill: string }> = []
  for (const cell of heatmap.cells) {
    if (cell.mastery < threshold) {
      weak.push({ conceptId: cell.conceptId, mastery: cell.mastery, skill: cell.skill })
    }
  }
  return weak.sort((a, b) => a.mastery - b.mastery)
}

export function findStagnantConcepts(
  store: AnalyticsStore,
  stagnationDays: number = 7,
): string[] {
  const snapshots = store.getSnapshots()
  if (snapshots.length < stagnationDays) return []

  const recent = snapshots.slice(-stagnationDays)
  if (recent.length < 2) return []

  const conceptMasteryHistory = new Map<string, number[]>()
  for (const snap of recent) {
    for (const cs of snap.conceptStates) {
      if (!conceptMasteryHistory.has(cs.conceptId)) {
        conceptMasteryHistory.set(cs.conceptId, [])
      }
      conceptMasteryHistory.get(cs.conceptId)!.push(cs.mastery)
    }
  }

  const stagnant: string[] = []
  for (const [conceptId, masteryValues] of conceptMasteryHistory) {
    if (masteryValues.length < stagnationDays) continue
    const first = masteryValues[0]
    const last = masteryValues[masteryValues.length - 1]
    if (last - first < 0.05) {
      stagnant.push(conceptId)
    }
  }

  return stagnant.sort()
}

export function findRegressedConcepts(
  store: AnalyticsStore,
  declineThreshold: number = -0.05,
): Array<{ conceptId: string; decline: number }> {
  const snapshots = store.getSnapshots()
  if (snapshots.length < 14) return []

  const recent = snapshots.slice(-7)
  const baseline = snapshots.slice(-14, -7)
  if (recent.length === 0 || baseline.length === 0) return []

  const regressed: Array<{ conceptId: string; decline: number }> = []

  const recentStates = new Map<string, number>()
  for (const snap of recent) {
    for (const cs of snap.conceptStates) {
      recentStates.set(cs.conceptId, cs.mastery)
    }
  }

  const baselineStates = new Map<string, number>()
  for (const snap of baseline) {
    for (const cs of snap.conceptStates) {
      baselineStates.set(cs.conceptId, cs.mastery)
    }
  }

  for (const [conceptId, recentMastery] of recentStates) {
    const baselineMastery = baselineStates.get(conceptId)
    if (baselineMastery === undefined) continue
    const decline = recentMastery - baselineMastery
    if (decline < declineThreshold) {
      regressed.push({ conceptId, decline })
    }
  }

  return regressed.sort((a, b) => a.decline - b.decline)
}