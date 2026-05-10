import type { AnalyticsStore } from './analyticsStore.js'
import type { ConceptHeatmap } from './heatmap.js'
import type { SkillTrack } from '../schemas/common.js'

export interface PlateauDiagnostic {
  detected: boolean
  startedSnapshots: number
  severity: 'mild' | 'moderate' | 'severe'
  affectedMetrics: string[]
  recommendation: string
}

export interface RegressionDiagnostic {
  detected: boolean
  regressedMetrics: Array<{
    metricName: string
    currentValue: number
    baselineValue: number
    percentDecline: number
  }>
  severity: 'mild' | 'moderate' | 'severe'
  recommendation: string
}

export interface ImbalanceDiagnostic {
  detected: boolean
  score: number
  weakestSkill: SkillTrack | null
  strongestSkill: SkillTrack | null
  gap: number
  recommendation: string
}

export interface CurriculumDiagnostic {
  timestamp: string
  plateau: PlateauDiagnostic
  regression: RegressionDiagnostic
  imbalance: ImbalanceDiagnostic
  overallHealth: 'good' | 'concerning' | 'poor'
}

const SKILLS: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

export function detectPlateau(
  store: AnalyticsStore,
  minStagnationDays: number = 7,
): PlateauDiagnostic {
  const snapshots = store.getSnapshots()
  if (snapshots.length < minStagnationDays) {
    return {
      detected: false,
      startedSnapshots: 0,
      severity: 'mild',
      affectedMetrics: [],
      recommendation: 'Not enough data to detect plateaus.',
    }
  }

  const recent = snapshots.slice(-minStagnationDays)
  if (recent.length < 3) {
    return { detected: false, startedSnapshots: 0, severity: 'mild', affectedMetrics: [], recommendation: 'Not enough data to detect plateaus.' }
  }

  const affectedMetrics: string[] = []

  const studyMinutes = recent.map(s => s.studyMinutes)
  const minutesMean = studyMinutes.reduce((a, b) => a + b, 0) / studyMinutes.length
  const minutesVariance = studyMinutes.reduce((sum, v) => sum + (v - minutesMean) ** 2, 0) / studyMinutes.length
  if (Math.sqrt(minutesVariance) < minutesMean * 0.1 && minutesMean > 0) {
    affectedMetrics.push('study-minutes')
  }

  for (const skill of SKILLS) {
    const scores = recent.map(s => s.skillScores[skill])
    const scoreMean = scores.reduce((a, b) => a + b, 0) / scores.length
    const scoreVariance = scores.reduce((sum, v) => sum + (v - scoreMean) ** 2, 0) / scores.length
    if (Math.sqrt(scoreVariance) < 2) {
      affectedMetrics.push(`skill-${skill}`)
    }
  }

  const detected = affectedMetrics.length > 0
  const severity: 'mild' | 'moderate' | 'severe' =
    affectedMetrics.length >= 3 ? 'severe' :
    affectedMetrics.length >= 2 ? 'moderate' :
    'mild'

  return {
    detected,
    startedSnapshots: recent.length,
    severity,
    affectedMetrics,
    recommendation: detected
      ? `Plateau detected in ${affectedMetrics.length} metric(s): ${affectedMetrics.join(', ')}. Try varying practice types or increasing difficulty.`
      : 'No plateau detected.',
  }
}

export function detectRegression(
  store: AnalyticsStore,
  baselineDays: number = 14,
): RegressionDiagnostic {
  const snapshots = store.getSnapshots()
  if (snapshots.length < baselineDays + 1) {
    return {
      detected: false,
      regressedMetrics: [],
      severity: 'mild',
      recommendation: 'Not enough data to detect regression.',
    }
  }

  const recent = snapshots.slice(-7)
  const baseline = snapshots.slice(-baselineDays, -7)
  if (recent.length === 0 || baseline.length === 0) {
    return { detected: false, regressedMetrics: [], severity: 'mild', recommendation: 'Not enough data.' }
  }

  const regressedMetrics: Array<{ metricName: string; currentValue: number; baselineValue: number; percentDecline: number }> = []

  for (const skill of SKILLS) {
    const currentScores = recent.map(s => s.skillScores[skill])
    const currentAvg = currentScores.reduce((a, b) => a + b, 0) / currentScores.length
    const baselineScores = baseline.map(s => s.skillScores[skill])
    const baselineAvg = baselineScores.reduce((a, b) => a + b, 0) / baselineScores.length

    if (currentAvg < baselineAvg && baselineAvg > 0) {
      const pctDecline = ((baselineAvg - currentAvg) / baselineAvg) * 100
      regressedMetrics.push({
        metricName: `skill-${skill}`,
        currentValue: currentAvg,
        baselineValue: baselineAvg,
        percentDecline: pctDecline,
      })
    }
  }

  const detected = regressedMetrics.length > 0
  const worstDecline = regressedMetrics.reduce((max, m) => Math.max(max, m.percentDecline), 0)
  const severity: 'mild' | 'moderate' | 'severe' =
    worstDecline > 20 ? 'severe' :
    worstDecline > 10 ? 'moderate' :
    'mild'

  return {
    detected,
    regressedMetrics,
    severity,
    recommendation: detected
      ? `Regression detected in ${regressedMetrics.length} skill(s). Worst: ${regressedMetrics[0].metricName} declined ${regressedMetrics[0].percentDecline.toFixed(1)}%. Review recent practice patterns.`
      : 'No significant regression detected.',
  }
}

export function detectImbalance(
  heatmap: ConceptHeatmap,
  maxGap: number = 0.15,
): ImbalanceDiagnostic {
  const strengths = SKILLS.map(s => ({ skill: s, mastery: heatmap.bySkill[s].averageMastery }))
    .filter(s => heatmap.bySkill[s.skill].conceptCount > 0)

  if (strengths.length < 2) {
    return { detected: false, score: 0, weakestSkill: null, strongestSkill: null, gap: 0, recommendation: 'Not enough skills with data.' }
  }

  strengths.sort((a, b) => a.mastery - b.mastery)
  const weakest = strengths[0]
  const strongest = strengths[strengths.length - 1]
  const gap = strongest.mastery - weakest.mastery

  // Coefficient of variation as imbalance score
  const avgMastery = strengths.reduce((s, x) => s + x.mastery, 0) / strengths.length
  const variance = strengths.reduce((sum, s) => sum + (s.mastery - avgMastery) ** 2, 0) / strengths.length
  const score = avgMastery > 0 ? Math.sqrt(variance) / avgMastery : 0

  return {
    detected: gap > maxGap,
    score,
    weakestSkill: weakest.skill,
    strongestSkill: strongest.skill,
    gap,
    recommendation: gap > maxGap
      ? `Skill imbalance detected: ${weakest.skill} (${(weakest.mastery * 100).toFixed(0)}%) vs ${strongest.skill} (${(strongest.mastery * 100).toFixed(0)}%). Gap: ${(gap * 100).toFixed(0)}%. Focus on ${weakest.skill} practice.`
      : 'Skills are reasonably balanced.',
  }
}

export function runFullDiagnostic(
  store: AnalyticsStore,
  heatmap: ConceptHeatmap,
): CurriculumDiagnostic {
  const plateau = detectPlateau(store)
  const regression = detectRegression(store)
  const imbalance = detectImbalance(heatmap)

  const issueCount = [plateau.detected, regression.detected, imbalance.detected].filter(Boolean).length
  const overallHealth: 'good' | 'concerning' | 'poor' =
    issueCount >= 2 ? 'poor' :
    issueCount >= 1 ? 'concerning' :
    'good'

  return {
    timestamp: new Date().toISOString(),
    plateau,
    regression,
    imbalance,
    overallHealth,
  }
}
