import type { Progress, StudySession, Mistake } from '../schemas/progress.js'
import type { DailySnapshot, WeeklyAggregate, ConceptState } from './schemas.js'
import type { AnalyticsStore } from './analyticsStore.js'
import type { MasteryRegistry } from '../content/masteryRegistry.js'
import type { SkillTrack, CefrLevel } from '../schemas/common.js'
import { overallLevel } from '../progress/levels.js'
import { computeStreak } from '../stats/metrics.js'

export interface PipelineInput {
  progress: Progress
  sessions: StudySession[]
  mistakes: Mistake[]
  masteryRegistry?: MasteryRegistry
}

export function collectDailySnapshot(input: PipelineInput): DailySnapshot {
  const today = new Date().toISOString().slice(0, 10)
  const todaySessions = input.sessions.filter(s => s.date.slice(0, 10) === today)
  const totalMinutes = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0)
  const outputDone = todaySessions.some(s => s.outputDone)

  const concepts: ConceptState[] = []
  let conceptsPracticed = 0
  let conceptsMastered = 0
  let conceptsAtRisk = 0

  if (input.masteryRegistry) {
    for (const record of input.masteryRegistry.getAll()) {
      const retention = input.masteryRegistry.calculateRetention(record.conceptId)
      const risk = input.masteryRegistry.getForgettingRisk(record.conceptId)
      concepts.push({
        conceptId: record.conceptId,
        mastery: record.mastery,
        confidence: record.confidence,
        retention,
        practiceCount: record.practiceCount,
      })
      if (record.practiceCount > 0) conceptsPracticed++
      if (record.mastery >= 0.8) conceptsMastered++
      if (risk === 'high') conceptsAtRisk++
    }
  }

  const skillScores = {
    grammar: input.progress.skillScores.grammar ?? 0,
    vocabulary: input.progress.skillScores.vocabulary ?? 0,
    listening: input.progress.skillScores.listening ?? 0,
    speaking: input.progress.skillScores.speaking ?? 0,
    writing: input.progress.skillScores.writing ?? 0,
  }

  return {
    date: today,
    skillScores,
    overallLevel: overallLevel(skillScores),
    studyMinutes: totalMinutes,
    outputDone,
    conceptsPracticed,
    conceptsMastered,
    conceptsAtRisk,
    mistakeCount: input.mistakes.length,
    unresolvedMistakes: input.mistakes.filter(m => !m.resolved).length,
    streakDay: computeStreak(input.sessions),
    conceptStates: concepts,
  }
}

export function computeWeeklyAggregate(
  store: AnalyticsStore,
  weekStart: Date,
): WeeklyAggregate {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)

  const startStr = weekStart.toISOString().slice(0, 10)
  const endStr = weekEnd.toISOString().slice(0, 10)
  const weekSnapshots = store.getSnapshots(startStr, endStr)

  // Previous week for delta
  const prevStart = new Date(weekStart)
  prevStart.setDate(prevStart.getDate() - 7)
  const prevEnd = new Date(prevStart)
  prevEnd.setDate(prevEnd.getDate() + 6)
  const prevSnapshots = store.getSnapshots(
    prevStart.toISOString().slice(0, 10),
    prevEnd.toISOString().slice(0, 10),
  )

  const totalMinutes = weekSnapshots.reduce((s, d) => s + d.studyMinutes, 0)
  const activeDays = new Set(weekSnapshots.filter(d => d.studyMinutes > 0).map(d => d.date)).size
  const outputDays = weekSnapshots.filter(d => d.outputDone).length
  const prevMinutes = prevSnapshots.reduce((s, d) => s + d.studyMinutes, 0)

  // Compute per-skill deltas
  const skills: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
  const latest = weekSnapshots[weekSnapshots.length - 1]
  const prevLatest = prevSnapshots[prevSnapshots.length - 1]
  const skillsDelta = {} as Record<SkillTrack, number>
  for (const skill of skills) {
    const current = latest?.skillScores[skill] ?? 0
    const previous = prevLatest?.skillScores[skill] ?? current
    skillsDelta[skill] = current - previous
  }

  const avgMastery =
    weekSnapshots.length > 0
      ? weekSnapshots.reduce((s, d) => {
          const avg = d.conceptStates.reduce((a, c) => a + c.mastery, 0) / Math.max(1, d.conceptStates.length)
          return s + avg
        }, 0) / weekSnapshots.length
      : 0

  return {
    weekStart: startStr,
    weekEnd: endStr,
    totalStudyMinutes: totalMinutes,
    outputDays,
    activeDays,
    skillsDelta,
    conceptsLearned: latest?.conceptsMastered ?? 0,
    conceptsForgotten: latest?.conceptsAtRisk ?? 0,
    topWeakConcepts: [],
    averageMastery: avgMastery,
  }
}

export function runDailyPipeline(input: PipelineInput, store: AnalyticsStore): void {
  const snapshot = collectDailySnapshot(input)
  store.addSnapshot(snapshot)

  // Check if we crossed a week boundary
  const today = new Date()
  const dayOfWeek = today.getDay()
  // Monday = 1, Sunday = 0. If today is Sunday, compute weekly aggregate
  if (dayOfWeek === 0) {
    const weekStart = new Date(today)
    weekStart.setDate(weekStart.getDate() - 6)
    weekStart.setHours(0, 0, 0, 0)
    const aggregate = computeWeeklyAggregate(store, weekStart)
    store.addWeeklyAggregate(aggregate)
  }
}
