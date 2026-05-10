import { describe, it, expect } from 'vitest'
import { generateHeatmap, getWeakestSkill, getStrongestSkill } from '../../src/core/analytics/heatmap.js'
import type { MasteryRegistry } from '../../src/core/content/masteryRegistry.js'
import type { MasteryRecord } from '../../src/core/content/masteryRegistry.js'

describe('generateHeatmap', () => {
  it('returns empty heatmap when no registry', () => {
    const heatmap = generateHeatmap(undefined)
    expect(heatmap.cells).toHaveLength(0)
    expect(heatmap.overallMastery).toBe(0)
    expect(heatmap.imbalanceScore).toBe(0)
  })

  it('includes all concepts from registry', () => {
    const registry = makeMockRegistry([
      { conceptId: 'grammar/tenses', mastery: 0.8, confidence: 0.7, practiceCount: 5 },
      { conceptId: 'vocabulary/daily', mastery: 0.4, confidence: 0.5, practiceCount: 2 },
    ])
    const heatmap = generateHeatmap(registry)
    expect(heatmap.cells).toHaveLength(2)
    expect(heatmap.overallMastery).toBeCloseTo(0.6, 10)
  })

  it('computes bySkill summaries', () => {
    const registry = makeMockRegistry([
      { conceptId: 'grammar/tenses', mastery: 0.9, confidence: 0.8, practiceCount: 10 },
      { conceptId: 'grammar/verbs', mastery: 0.3, confidence: 0.4, practiceCount: 1 },
    ])
    const heatmap = generateHeatmap(registry)
    expect(heatmap.bySkill.grammar.conceptCount).toBe(2)
    expect(heatmap.bySkill.grammar.averageMastery).toBeCloseTo(0.6, 10)
    expect(heatmap.bySkill.grammar.totalPracticeCount).toBe(11)
  })

  it('computes byConcept summaries', () => {
    const registry = makeMockRegistry([
      { conceptId: 'grammar/tenses', mastery: 0.7, confidence: 0.6, practiceCount: 5 },
    ])
    const heatmap = generateHeatmap(registry)
    expect(heatmap.byConcept).toHaveLength(1)
    expect(heatmap.byConcept[0].conceptId).toBe('grammar/tenses')
    expect(heatmap.byConcept[0].averageMastery).toBeCloseTo(0.7, 10)
  })

  it('detects at-risk concepts', () => {
    const registry = makeMockRegistry([
      { conceptId: 'grammar/tenses', mastery: 0.9, confidence: 0.8, practiceCount: 10 },
    ])
    const heatmap = generateHeatmap(registry)
    expect(heatmap.bySkill.grammar.atRiskCount).toBe(0)
  })

  it('has a timestamp', () => {
    const registry = makeMockRegistry([])
    const heatmap = generateHeatmap(registry)
    expect(heatmap.timestamp).toBeTruthy()
    expect(() => new Date(heatmap.timestamp)).not.toThrow()
  })
})

describe('getWeakestSkill', () => {
  it('returns skill with lowest average mastery', () => {
    const registry = makeMockRegistry([
      { conceptId: 'grammar/tenses', mastery: 0.9, confidence: 0.8, practiceCount: 10 },
      { conceptId: 'speaking/fluency', mastery: 0.2, confidence: 0.3, practiceCount: 1 },
    ])
    const heatmap = generateHeatmap(registry)
    const weakest = getWeakestSkill(heatmap)
    expect(weakest?.skill).toBe('speaking')
  })

  it('returns null for empty heatmap', () => {
    const heatmap = generateHeatmap(undefined)
    expect(getWeakestSkill(heatmap)).toBeNull()
  })
})

describe('getStrongestSkill', () => {
  it('returns skill with highest average mastery', () => {
    const registry = makeMockRegistry([
      { conceptId: 'grammar/tenses', mastery: 0.9, confidence: 0.8, practiceCount: 10 },
      { conceptId: 'speaking/fluency', mastery: 0.3, confidence: 0.4, practiceCount: 2 },
    ])
    const heatmap = generateHeatmap(registry)
    const strongest = getStrongestSkill(heatmap)
    expect(strongest?.skill).toBe('grammar')
  })

  it('returns null for empty heatmap', () => {
    const heatmap = generateHeatmap(undefined)
    expect(getStrongestSkill(heatmap)).toBeNull()
  })
})

// ── Mock ──

function makeMockRegistry(records: Array<{
  conceptId: string
  mastery: number
  confidence: number
  practiceCount: number
}>): MasteryRegistry {
  const map = new Map(records.map(r => [r.conceptId, {
    conceptId: r.conceptId,
    mastery: r.mastery,
    confidence: r.confidence,
    practiceCount: r.practiceCount,
    lastPracticedAt: new Date().toISOString(),
    streakCorrect: 3,
    difficulty: 5,
    history: [],
  }]))

  return {
    getAll: () => Array.from(map.values()),
    calculateRetention: (_conceptId: string) => 0.5,
    getForgettingRisk: (_conceptId: string) => 'low' as 'high' | 'medium' | 'low',
    getReviewUrgency: (_conceptId: string) => 30,
    has: (id: string) => map.has(id),
    get: (id: string) => map.get(id),
  } as unknown as MasteryRegistry
}
