import type { MasteryRegistry } from '../content/masteryRegistry.js'
import type { SkillTrack } from '../schemas/common.js'

export interface HeatmapCell {
  conceptId: string
  skill: SkillTrack
  mastery: number
  confidence: number
  retention: number
  risk: 'high' | 'medium' | 'low'
  practiceCount: number
}

export interface SkillSummary {
  averageMastery: number
  conceptCount: number
  atRiskCount: number
  totalPracticeCount: number
}

export interface ConceptSummary {
  conceptId: string
  averageMastery: number
  weakestSkill: SkillTrack
  totalPractice: number
}

export interface ConceptHeatmap {
  timestamp: string
  cells: HeatmapCell[]
  bySkill: Record<SkillTrack, SkillSummary>
  byConcept: ConceptSummary[]
  overallMastery: number
  imbalanceScore: number
}

const SKILLS: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

/**
 * Infers a skill track from a concept's taxonomy ID.
 * Concepts are stored as "taxonomy/topic" IDs (e.g. "grammar/tenses").
 * If no slash, returns the conceptId itself as the skill.
 */
function inferSkill(conceptId: string): SkillTrack {
  const track = conceptId.split('/')[0] as SkillTrack
  if (SKILLS.includes(track)) return track
  for (const skill of SKILLS) {
    if (conceptId.toLowerCase().includes(skill)) return skill
  }
  return 'vocabulary'
}

export function generateHeatmap(masteryRegistry?: MasteryRegistry): ConceptHeatmap {
  const timestamp = new Date().toISOString()
  const cells: HeatmapCell[] = []
  const bySkill: Record<SkillTrack, SkillSummary> = {} as Record<SkillTrack, SkillSummary>
  const conceptMap = new Map<string, { conceptId: string; cells: HeatmapCell[] }>()

  for (const skill of SKILLS) {
    bySkill[skill] = { averageMastery: 0, conceptCount: 0, atRiskCount: 0, totalPracticeCount: 0 }
  }

  if (!masteryRegistry) {
    return { timestamp, cells, bySkill, byConcept: [], overallMastery: 0, imbalanceScore: 0 }
  }

  for (const record of masteryRegistry.getAll()) {
    const skill = inferSkill(record.conceptId)
    const retention = masteryRegistry.calculateRetention(record.conceptId)
    const risk = masteryRegistry.getForgettingRisk(record.conceptId)

    const cell: HeatmapCell = {
      conceptId: record.conceptId,
      skill,
      mastery: record.mastery,
      confidence: record.confidence,
      retention,
      risk,
      practiceCount: record.practiceCount,
    }

    cells.push(cell)

    bySkill[skill].conceptCount++
    bySkill[skill].averageMastery += record.mastery
    bySkill[skill].totalPracticeCount += record.practiceCount
    if (risk === 'high') bySkill[skill].atRiskCount++

    if (!conceptMap.has(record.conceptId)) {
      conceptMap.set(record.conceptId, { conceptId: record.conceptId, cells: [] })
    }
    conceptMap.get(record.conceptId)!.cells.push(cell)
  }

  for (const skill of SKILLS) {
    if (bySkill[skill].conceptCount > 0) {
      bySkill[skill].averageMastery /= bySkill[skill].conceptCount
    }
  }

  const byConcept: ConceptSummary[] = []
  for (const [conceptId, data] of conceptMap) {
    const masteryValues = data.cells.map(c => c.mastery)
    const avgMastery = masteryValues.reduce((a, b) => a + b, 0) / masteryValues.length

    let weakestSkill: SkillTrack = data.cells[0]?.skill ?? 'vocabulary'
    let weakestMastery = Infinity
    for (const cell of data.cells) {
      if (cell.mastery < weakestMastery) {
        weakestMastery = cell.mastery
        weakestSkill = cell.skill
      }
    }

    byConcept.push({
      conceptId,
      averageMastery: avgMastery,
      weakestSkill,
      totalPractice: data.cells.reduce((s, c) => s + c.practiceCount, 0),
    })
  }

  const allMastery = cells.map(c => c.mastery)
  const overallMastery = allMastery.length > 0
    ? allMastery.reduce((a, b) => a + b, 0) / allMastery.length
    : 0

  // Imbalance score: coefficient of variation across skill averages
  const skillAvgs = SKILLS.map(s => bySkill[s].averageMastery)
  const avgOfAvgs = skillAvgs.reduce((a, b) => a + b, 0) / SKILLS.length
  const variance = skillAvgs.reduce((sum, v) => sum + (v - avgOfAvgs) ** 2, 0) / SKILLS.length
  const imbalanceScore = avgOfAvgs > 0 ? Math.sqrt(variance) / avgOfAvgs : 0

  return { timestamp, cells, bySkill, byConcept, overallMastery, imbalanceScore }
}

export function getWeakestSkill(heatmap: ConceptHeatmap): { skill: SkillTrack; mastery: number } | null {
  let weakest: { skill: SkillTrack; mastery: number } | null = null
  for (const skill of SKILLS) {
    const summary = heatmap.bySkill[skill]
    if (summary.conceptCount === 0) continue
    if (!weakest || summary.averageMastery < weakest.mastery) {
      weakest = { skill, mastery: summary.averageMastery }
    }
  }
  return weakest
}

export function getStrongestSkill(heatmap: ConceptHeatmap): { skill: SkillTrack; mastery: number } | null {
  let strongest: { skill: SkillTrack; mastery: number } | null = null
  for (const skill of SKILLS) {
    const summary = heatmap.bySkill[skill]
    if (summary.conceptCount === 0) continue
    if (!strongest || summary.averageMastery > strongest.mastery) {
      strongest = { skill, mastery: summary.averageMastery }
    }
  }
  return strongest
}
