import { describe, it, expect, beforeEach } from 'vitest'
import { collectDailySnapshot, computeWeeklyAggregate } from '../../src/core/analytics/pipeline.js'
import type { PipelineInput } from '../../src/core/analytics/pipeline.js'
import { AnalyticsStore, initAnalyticsStore, resetAnalyticsStore } from '../../src/core/analytics/analyticsStore.js'
import type { Progress, StudySession, Mistake } from '../../src/core/schemas/progress.js'

describe('collectDailySnapshot', () => {
  it('returns a valid snapshot for empty data', () => {
    const input = makeInput({})
    const snapshot = collectDailySnapshot(input)
    expect(snapshot.date).toBeTruthy()
    expect(snapshot.studyMinutes).toBe(0)
    expect(snapshot.outputDone).toBe(false)
    expect(snapshot.conceptStates).toEqual([])
    expect(snapshot.skillScores.grammar).toBe(10)
    expect(snapshot.conceptsPracticed).toBe(0)
    expect(snapshot.conceptsMastered).toBe(0)
    expect(snapshot.conceptsAtRisk).toBe(0)
  })

  it('aggregates today sessions', () => {
    const today = new Date().toISOString().slice(0, 10)
    const input = makeInput({
      sessions: [{
        id: 's1',
        date: today + 'T10:00:00.000Z',
        durationMinutes: 25,
        tracks: ['grammar'],
        lessonIds: [],
        speakingMinutes: 5,
        writingWords: 0,
        mistakesCount: 0,
        outputDone: true,
        createdAt: today + 'T10:00:00.000Z',
      }],
    })
    const snapshot = collectDailySnapshot(input)
    expect(snapshot.studyMinutes).toBe(25)
    expect(snapshot.outputDone).toBe(true)
  })

  it('counts mistakes', () => {
    const input = makeInput({
      mistakes: [
        { id: 'm1', resolved: false } as Mistake,
        { id: 'm2', resolved: true } as Mistake,
        { id: 'm3', resolved: false } as Mistake,
      ],
    })
    const snapshot = collectDailySnapshot(input)
    expect(snapshot.mistakeCount).toBe(3)
    expect(snapshot.unresolvedMistakes).toBe(2)
  })
})

describe('computeWeeklyAggregate', () => {
  let store: AnalyticsStore

  beforeEach(() => {
    resetAnalyticsStore()
    store = initAnalyticsStore()
  })

  it('computes aggregate from daily snapshots', () => {
    // Add 7 daily snapshots (Mon-Sun)
    for (let i = 0; i < 7; i++) {
      store.addSnapshot({
        date: `2026-05-${String(4 + i).padStart(2, '0')}`,
        skillScores: { grammar: 50, vocabulary: 50, listening: 50, speaking: 50, writing: 50 },
        overallLevel: 'B1',
        studyMinutes: 30,
        outputDone: i % 2 === 0,
        conceptsPracticed: 3,
        conceptsMastered: 1,
        conceptsAtRisk: 1,
        mistakeCount: 2,
        unresolvedMistakes: 1,
        streakDay: i + 1,
        conceptStates: [{ conceptId: 'test', mastery: 0.7, confidence: 0.6, retention: 0.5, practiceCount: 3 }],
      })
    }

    const weekStart = new Date('2026-05-04')
    const aggregate = computeWeeklyAggregate(store, weekStart)
    expect(aggregate.weekStart).toBe('2026-05-04')
    expect(aggregate.weekEnd).toBe('2026-05-10')
    expect(aggregate.totalStudyMinutes).toBe(210) // 7 * 30
    expect(aggregate.outputDays).toBe(4) // every other day
    expect(aggregate.activeDays).toBe(7) // all have minutes > 0
  })
})

// ── Helpers ──

function makeInput(overrides: {
  sessions?: Partial<StudySession>[]
  mistakes?: Partial<Mistake>[]
}): PipelineInput {
  return {
    progress: {
      skillScores: { grammar: 10, vocabulary: 10, listening: 5, speaking: 5, writing: 5 },
      completedTopics: [],
      lessonChecklistState: {},
      scoreEvents: [],
    },
    sessions: (overrides.sessions ?? []) as StudySession[],
    mistakes: (overrides.mistakes ?? []) as Mistake[],
  }
}
