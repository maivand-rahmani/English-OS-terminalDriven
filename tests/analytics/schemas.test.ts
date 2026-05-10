import { describe, it, expect } from 'vitest'
import {
  DailySnapshotSchema,
  WeeklyAggregateSchema,
  TrendSchema,
  ConceptStateSchema,
} from '../../src/core/analytics/schemas.js'

// ── Helpers ──

const validConceptState = {
  conceptId: 'concept-abc',
  mastery: 0.75,
  confidence: 0.8,
  retention: 0.6,
  practiceCount: 5,
}

const fullSnapshot = {
  date: '2026-05-10',
  skillScores: {
    grammar: 65,
    vocabulary: 70,
    listening: 55,
    speaking: 45,
    writing: 50,
  },
  overallLevel: 'B1',
  studyMinutes: 30,
  outputDone: true,
  conceptsPracticed: 8,
  conceptsMastered: 3,
  conceptsAtRisk: 2,
  mistakeCount: 5,
  unresolvedMistakes: 2,
  streakDay: 12,
  conceptStates: [validConceptState],
}

const fullAggregate = {
  weekStart: '2026-05-04',
  weekEnd: '2026-05-10',
  totalStudyMinutes: 210,
  outputDays: 5,
  activeDays: 6,
  skillsDelta: {
    grammar: 5,
    vocabulary: 3,
    listening: -2,
    speaking: 4,
    writing: 1,
  },
  conceptsLearned: 12,
  conceptsForgotten: 3,
  topWeakConcepts: ['present-perfect', 'phrasal-verbs'],
  averageMastery: 0.65,
}

// ── ConceptStateSchema ──

describe('ConceptStateSchema', () => {
  it('accepts valid minimal concept state', () => {
    const result = ConceptStateSchema.parse(validConceptState)
    expect(result.conceptId).toBe('concept-abc')
    expect(result.mastery).toBe(0.75)
    expect(result.confidence).toBe(0.8)
    expect(result.retention).toBe(0.6)
    expect(result.practiceCount).toBe(5)
  })

  it('accepts concept state with SM-2 fields', () => {
    const withSm2 = {
      ...validConceptState,
      sm2Ef: 2.5,
      sm2Repetitions: 3,
    }
    const result = ConceptStateSchema.parse(withSm2)
    expect(result.sm2Ef).toBe(2.5)
    expect(result.sm2Repetitions).toBe(3)
  })

  it('rejects mastery > 1', () => {
    expect(() =>
      ConceptStateSchema.parse({ ...validConceptState, mastery: 1.5 }),
    ).toThrow()
  })

  it('rejects negative practiceCount', () => {
    expect(() =>
      ConceptStateSchema.parse({ ...validConceptState, practiceCount: -1 }),
    ).toThrow()
  })

  it('rejects sm2Ef below 1.3', () => {
    expect(() =>
      ConceptStateSchema.parse({
        ...validConceptState,
        sm2Ef: 1.0,
        sm2Repetitions: 1,
      }),
    ).toThrow()
  })
})

// ── DailySnapshotSchema ──

describe('DailySnapshotSchema', () => {
  it('accepts a full valid snapshot', () => {
    const result = DailySnapshotSchema.parse(fullSnapshot)
    expect(result.date).toBe('2026-05-10')
    expect(result.skillScores.grammar).toBe(65)
    expect(result.overallLevel).toBe('B1')
    expect(result.conceptStates).toHaveLength(1)
  })

  it('rejects when required fields are missing', () => {
    const { date, ...missingDate } = fullSnapshot
    expect(() => DailySnapshotSchema.parse(missingDate)).toThrow()
  })

  it('rejects when skillScores is missing', () => {
    const { skillScores, ...noScores } = fullSnapshot
    expect(() => DailySnapshotSchema.parse(noScores)).toThrow()
  })

  it('rejects invalid CefrLevel', () => {
    expect(() =>
      DailySnapshotSchema.parse({
        ...fullSnapshot,
        overallLevel: 'A1',
      }),
    ).toThrow()
  })

  it('rejects negative studyMinutes', () => {
    expect(() =>
      DailySnapshotSchema.parse({
        ...fullSnapshot,
        studyMinutes: -5,
      }),
    ).toThrow()
  })

  it('rejects non-boolean outputDone', () => {
    expect(() =>
      DailySnapshotSchema.parse({
        ...fullSnapshot,
        outputDone: 'yes',
      }),
    ).toThrow()
  })

  it('rejects skill score above 100', () => {
    expect(() =>
      DailySnapshotSchema.parse({
        ...fullSnapshot,
        skillScores: { ...fullSnapshot.skillScores, grammar: 150 },
      }),
    ).toThrow()
  })

  it('rejects missing tracks in skillScores', () => {
    const { grammar, ...partialScores } = fullSnapshot.skillScores
    expect(() =>
      DailySnapshotSchema.parse({
        ...fullSnapshot,
        skillScores: partialScores,
      }),
    ).toThrow()
  })
})

// ── WeeklyAggregateSchema ──

describe('WeeklyAggregateSchema', () => {
  it('accepts valid aggregate', () => {
    const result = WeeklyAggregateSchema.parse(fullAggregate)
    expect(result.weekStart).toBe('2026-05-04')
    expect(result.totalStudyMinutes).toBe(210)
    expect(result.skillsDelta.writing).toBe(1)
  })

  it('rejects outputDays > 7', () => {
    expect(() =>
      WeeklyAggregateSchema.parse({
        ...fullAggregate,
        outputDays: 8,
      }),
    ).toThrow()
  })

  it('accepts all 5 skill tracks in skillsDelta', () => {
    const result = WeeklyAggregateSchema.parse(fullAggregate)
    expect(Object.keys(result.skillsDelta).sort()).toEqual([
      'grammar',
      'listening',
      'speaking',
      'vocabulary',
      'writing',
    ])
  })

  it('rejects missing required fields', () => {
    const { weekStart, ...missing } = fullAggregate
    expect(() => WeeklyAggregateSchema.parse(missing)).toThrow()
  })

  it('rejects negative activeDays', () => {
    expect(() =>
      WeeklyAggregateSchema.parse({
        ...fullAggregate,
        activeDays: -1,
      }),
    ).toThrow()
  })

  it('rejects averageMastery above 1', () => {
    expect(() =>
      WeeklyAggregateSchema.parse({
        ...fullAggregate,
        averageMastery: 1.5,
      }),
    ).toThrow()
  })

  it('rejects missing tracks in skillsDelta', () => {
    const { grammar, ...partialDelta } = fullAggregate.skillsDelta
    expect(() =>
      WeeklyAggregateSchema.parse({
        ...fullAggregate,
        skillsDelta: partialDelta,
      }),
    ).toThrow()
  })
})

// ── TrendSchema ──

describe('TrendSchema', () => {
  it('accepts valid trend for each direction type', () => {
    const base = {
      metric: 'daily-study-minutes',
      slope: 2.5,
      mean: 30,
      stdDev: 8,
      windowDays: 7,
    }

    const improving = TrendSchema.parse({ ...base, direction: 'improving' })
    expect(improving.direction).toBe('improving')

    const declining = TrendSchema.parse({ ...base, direction: 'declining' })
    expect(declining.direction).toBe('declining')

    const plateau = TrendSchema.parse({ ...base, direction: 'plateau' })
    expect(plateau.direction).toBe('plateau')

    const volatile = TrendSchema.parse({ ...base, direction: 'volatile' })
    expect(volatile.direction).toBe('volatile')
  })

  it('rejects windowDays < 3', () => {
    expect(() =>
      TrendSchema.parse({
        metric: 'daily-study-minutes',
        direction: 'improving',
        slope: 2.5,
        mean: 30,
        stdDev: 8,
        windowDays: 2,
      }),
    ).toThrow()
  })

  it('rejects invalid direction', () => {
    expect(() =>
      TrendSchema.parse({
        metric: 'daily-study-minutes',
        direction: 'unknown',
        slope: 2.5,
        mean: 30,
        stdDev: 8,
        windowDays: 7,
      }),
    ).toThrow()
  })

  it('accepts windowDays equal to 3 (boundary)', () => {
    const result = TrendSchema.parse({
      metric: 'daily-study-minutes',
      direction: 'improving',
      slope: 2.5,
      mean: 30,
      stdDev: 8,
      windowDays: 3,
    })
    expect(result.windowDays).toBe(3)
  })

  it('rejects missing required fields', () => {
    const { metric, ...missing } = {
      metric: 'daily-study-minutes',
      direction: 'improving' as const,
      slope: 2.5,
      mean: 30,
      stdDev: 8,
      windowDays: 7,
    }
    expect(() => TrendSchema.parse(missing)).toThrow()
  })
})
