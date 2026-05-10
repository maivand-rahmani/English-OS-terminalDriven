import { describe, it, expect, beforeEach } from 'vitest'
import {
  CurriculumBlueprint,
  CurriculumBlueprintSchema,
  CefrLevelRoadmapSchema,
  SkillBoundarySchema,
  LevelTransitionSchema,
  ReviewIntervalSchema,
  SkillWeightingSchema,
  SkillDomainSchema,
  ConceptOrderingEntrySchema,
  ReviewPrioritySchema,
  initCurriculumBlueprint,
  getCurriculumBlueprint,
  hasCurriculumBlueprint,
  resetCurriculumBlueprint,
  createDefaultBlueprint,
} from '../../src/core/content/curriculumBlueprint.js'
import type {
  CurriculumBlueprintData,
  CefrLevelRoadmap,
  SkillBoundary,
  LevelTransition,
  ReviewInterval,
  SkillWeighting,
  SkillDomain,
  ConceptOrderingEntry,
} from '../../src/core/content/curriculumBlueprint.js'
import type { CefrLevel, SkillTrack } from '../../src/core/schemas/common.js'
import type { ConceptRegistry } from '../../src/core/content/conceptRegistry.js'

// ── Helpers ──

function makeSkillDomain(overrides?: Partial<SkillDomain>): SkillDomain {
  return {
    skill: 'grammar',
    competencies: ['Present simple', 'Past simple'],
    keyDescriptors: ['Basic tense usage'],
    ...overrides,
  }
}

function makeConceptOrderingEntry(overrides?: Partial<ConceptOrderingEntry>): ConceptOrderingEntry {
  return {
    conceptId: 'a2-present-simple',
    order: 0,
    requiredForLevelUp: true,
    reviewPriority: 'core',
    ...overrides,
  }
}

function makeRoadmap(overrides?: Partial<CefrLevelRoadmap>): CefrLevelRoadmap {
  return {
    level: 'A2',
    label: 'Elementary',
    description: 'Basic level',
    skillDomains: [makeSkillDomain()],
    conceptOrdering: [
      makeConceptOrderingEntry(),
      makeConceptOrderingEntry({ conceptId: 'a2-greetings', order: 1, reviewPriority: 'important' }),
    ],
    estimatedHours: 80,
    ...overrides,
  }
}

function makeBoundary(overrides?: Partial<SkillBoundary>): SkillBoundary {
  return {
    skill: 'grammar',
    fromLevel: 'A2',
    toLevel: 'B1',
    distinguishingFeatures: ['New tenses appear'],
    newCompetencies: ['Present perfect'],
    ...overrides,
  }
}

function makeTransition(overrides?: Partial<LevelTransition>): LevelTransition {
  return {
    fromLevel: 'A2',
    toLevel: 'B1',
    masteryThreshold: 0.75,
    requiredConcepts: ['a2-present-simple'],
    minimumPracticeHours: 40,
    minDays: 30,
    recommendedDays: 60,
    ...overrides,
  }
}

function makeReviewInterval(overrides?: Partial<ReviewInterval>): ReviewInterval {
  return {
    level: 'A2',
    difficultyMin: 1,
    difficultyMax: 3,
    intervals: [1, 4, 8, 24],
    decayFactor: 0.6,
    ...overrides,
  }
}

function makeSkillWeighting(overrides?: Partial<SkillWeighting>): SkillWeighting {
  return {
    level: 'A2',
    weights: { grammar: 0.3, vocabulary: 0.25, listening: 0.2, speaking: 0.15, writing: 0.1 },
    focusAreas: ['grammar', 'vocabulary'],
    ...overrides,
  }
}

function makeBlueprintData(overrides?: Partial<CurriculumBlueprintData>): CurriculumBlueprintData {
  return {
    id: 'test-blueprint',
    version: '1.0.0',
    roadmap: [makeRoadmap()],
    boundaries: [makeBoundary()],
    transitions: [makeTransition()],
    reviewIntervals: [makeReviewInterval()],
    skillWeights: [makeSkillWeighting()],
    ...overrides,
  }
}

// ── Schema validation ──

describe('Schema validation', () => {
  it('validates a valid curriculum blueprint', () => {
    const data = makeBlueprintData()
    const result = CurriculumBlueprintSchema.safeParse(data)
    expect(result.success).toBe(true)
  })

  it('validates CefrLevelRoadmapSchema', () => {
    const result = CefrLevelRoadmapSchema.safeParse(makeRoadmap())
    expect(result.success).toBe(true)
  })

  it('rejects invalid CEFR level in roadmap', () => {
    const result = CefrLevelRoadmapSchema.safeParse(makeRoadmap({ level: 'Z9' as any }))
    expect(result.success).toBe(false)
  })

  it('validates SkillBoundarySchema', () => {
    const result = SkillBoundarySchema.safeParse(makeBoundary())
    expect(result.success).toBe(true)
  })

  it('validates SkillDomainSchema', () => {
    const result = SkillDomainSchema.safeParse(makeSkillDomain())
    expect(result.success).toBe(true)
  })

  it('validates ConceptOrderingEntrySchema', () => {
    const result = ConceptOrderingEntrySchema.safeParse(makeConceptOrderingEntry())
    expect(result.success).toBe(true)
  })

  it('rejects invalid reviewPriority', () => {
    const result = ReviewPrioritySchema.safeParse('invalid')
    expect(result.success).toBe(false)
  })

  it('accepts all valid review priorities', () => {
    expect(ReviewPrioritySchema.safeParse('core').success).toBe(true)
    expect(ReviewPrioritySchema.safeParse('important').success).toBe(true)
    expect(ReviewPrioritySchema.safeParse('supplementary').success).toBe(true)
  })

  it('validates LevelTransitionSchema', () => {
    const result = LevelTransitionSchema.safeParse(makeTransition())
    expect(result.success).toBe(true)
  })

  it('rejects masteryThreshold out of range (1.2)', () => {
    const result = LevelTransitionSchema.safeParse(makeTransition({ masteryThreshold: 1.2 }))
    expect(result.success).toBe(false)
  })

  it('validates ReviewIntervalSchema', () => {
    const result = ReviewIntervalSchema.safeParse(makeReviewInterval())
    expect(result.success).toBe(true)
  })

  it('rejects difficulty out of range (0)', () => {
    const result = ReviewIntervalSchema.safeParse(makeReviewInterval({ difficultyMin: 0 }))
    expect(result.success).toBe(false)
  })

  it('validates SkillWeightingSchema', () => {
    const result = SkillWeightingSchema.safeParse(makeSkillWeighting())
    expect(result.success).toBe(true)
  })

  it('rejects invalid SkillTrack in weights', () => {
    const result = SkillWeightingSchema.safeParse(
      makeSkillWeighting({ weights: { invalid: 0.5 } as any }),
    )
    expect(result.success).toBe(false)
  })

  it('rejects skill domain with empty competencies', () => {
    const result = SkillDomainSchema.safeParse(
      makeSkillDomain({ competencies: [] }),
    )
    expect(result.success).toBe(false)
  })
})

// ── CurriculumBlueprint — accessors ──

describe('CurriculumBlueprint — accessors', () => {
  let bp: CurriculumBlueprint

  beforeEach(() => {
    bp = new CurriculumBlueprint(makeBlueprintData())
  })

  it('constructor parses and stores data', () => {
    expect(bp).toBeInstanceOf(CurriculumBlueprint)
  })

  it('getRoadmap returns single roadmap for a level', () => {
    const road = bp.getRoadmap('A2')
    expect(road).not.toBeInstanceOf(Array)
    expect((road as CefrLevelRoadmap).level).toBe('A2')
  })

  it('getRoadmap returns all roadmaps when no level given', () => {
    const all = bp.getRoadmap()
    expect(Array.isArray(all)).toBe(true)
    expect((all as CefrLevelRoadmap[]).length).toBe(1)
  })

  it('getRoadmap returns empty array for unknown level', () => {
    const result = bp.getRoadmap('C2')
    expect(Array.isArray(result)).toBe(true)
    expect((result as CefrLevelRoadmap[]).length).toBe(0)
  })

  it('getConceptOrdering returns entries sorted by order', () => {
    const entries = bp.getConceptOrdering('A2')
    expect(entries.length).toBe(2)
    expect(entries[0].order).toBeLessThan(entries[1].order)
  })

  it('getConceptOrdering returns empty for unknown level', () => {
    expect(bp.getConceptOrdering('C2')).toEqual([])
  })

  it('getCoreConcepts filters by reviewPriority core', () => {
    const core = bp.getCoreConcepts('A2')
    expect(core).toContain('a2-present-simple')
    expect(core).not.toContain('a2-greetings')
  })

  it('getCoreConcepts returns empty for unknown level', () => {
    expect(bp.getCoreConcepts('C2')).toEqual([])
  })

  it('getBoundaries returns boundaries for fromLevel', () => {
    const boundaries = bp.getBoundaries('A2')
    expect(boundaries.length).toBe(1)
    expect(boundaries[0].skill).toBe('grammar')
  })

  it('getBoundaries filters by skill', () => {
    const boundaries = bp.getBoundaries('A2', 'grammar')
    expect(boundaries.length).toBe(1)
  })

  it('getBoundaries returns empty for skill with no match', () => {
    const boundaries = bp.getBoundaries('A2', 'writing')
    expect(boundaries).toEqual([])
  })

  it('getBoundaries returns empty for unknown fromLevel', () => {
    expect(bp.getBoundaries('C2')).toEqual([])
  })

  it('getTransition returns transition for fromLevel', () => {
    const t = bp.getTransition('A2')
    expect(t).toBeDefined()
    expect(t!.toLevel).toBe('B1')
  })

  it('getTransition returns undefined for unknown level', () => {
    expect(bp.getTransition('C2')).toBeUndefined()
  })

  it('getReviewIntervals returns intervals for matching difficulty', () => {
    const intervals = bp.getReviewIntervals('A2', 2)
    expect(intervals.length).toBeGreaterThan(0)
    expect(intervals).toEqual([1, 4, 8, 24])
  })

  it('getReviewIntervals returns empty for difficulty outside range', () => {
    const intervals = bp.getReviewIntervals('A2', 99)
    expect(intervals).toEqual([])
  })

  it('getReviewIntervals returns empty for unknown level', () => {
    expect(bp.getReviewIntervals('C2', 2)).toEqual([])
  })

  it('getSkillWeights returns weights for level', () => {
    const w = bp.getSkillWeights('A2')
    expect(w.grammar).toBe(0.3)
    expect(w.vocabulary).toBe(0.25)
  })

  it('getSkillWeights returns empty object for unknown level', () => {
    const w = bp.getSkillWeights('C2')
    expect(Object.keys(w)).toEqual([])
    expect(Object.keys(w).length).toBe(0)
  })

  it('getEstimatedHours returns hours for level', () => {
    expect(bp.getEstimatedHours('A2')).toBe(80)
  })

  it('getEstimatedHours returns 0 for unknown level', () => {
    expect(bp.getEstimatedHours('C2')).toBe(0)
  })

  it('getProgressionPath returns levels in order', () => {
    expect(bp.getProgressionPath()).toEqual(['A2'])
  })

  it('toJSON returns blueprint data', () => {
    const json = bp.toJSON()
    expect(json.id).toBe('test-blueprint')
    expect(json.version).toBe('1.0.0')
    expect(json.roadmap).toBeDefined()
  })
})

// ── Review intervals ──

describe('Review intervals', () => {
  it('selects correct interval for difficulty within range', () => {
    const bp = new CurriculumBlueprint(makeBlueprintData({
      reviewIntervals: [
        { level: 'A2', difficultyMin: 1, difficultyMax: 3, intervals: [1, 4, 8], decayFactor: 0.6 },
        { level: 'A2', difficultyMin: 4, difficultyMax: 6, intervals: [2, 8, 16], decayFactor: 0.6 },
      ],
    }))
    expect(bp.getReviewIntervals('A2', 2)).toEqual([1, 4, 8])
    expect(bp.getReviewIntervals('A2', 5)).toEqual([2, 8, 16])
  })

  it('returns empty for difficulty not in any range', () => {
    const bp = new CurriculumBlueprint(makeBlueprintData({
      reviewIntervals: [
        { level: 'A2', difficultyMin: 1, difficultyMax: 3, intervals: [1, 4, 8], decayFactor: 0.6 },
      ],
    }))
    expect(bp.getReviewIntervals('A2', 7)).toEqual([])
  })

  it('intervals increase with level (spacing effect)', () => {
    const bp = createDefaultBlueprint()
    const a2Intervals = bp.getReviewIntervals('A2', 2)
    const b1Intervals = bp.getReviewIntervals('B1', 2)
    const c2Intervals = bp.getReviewIntervals('C2', 2)

    // Each level should have longer first interval than previous
    expect(a2Intervals[0]).toBeLessThan(b1Intervals[0])
    expect(b1Intervals[0]).toBeLessThan(c2Intervals[0])
  })
})

// ── Default blueprint ──

describe('Default blueprint', () => {
  let bp: CurriculumBlueprint

  beforeEach(() => {
    bp = createDefaultBlueprint()
  })

  it('creates a valid blueprint', () => {
    const result = CurriculumBlueprintSchema.safeParse(bp.toJSON())
    expect(result.success).toBe(true)
  })

  it('has all 5 CEFR levels', () => {
    expect(bp.getProgressionPath()).toEqual(['A2', 'B1', 'B2', 'C1', 'C2'])
  })

  it('has correct estimated hours per level', () => {
    expect(bp.getEstimatedHours('A2')).toBe(80)
    expect(bp.getEstimatedHours('B1')).toBe(120)
    expect(bp.getEstimatedHours('B2')).toBe(180)
    expect(bp.getEstimatedHours('C1')).toBe(240)
    expect(bp.getEstimatedHours('C2')).toBe(300)
  })

  it('has 4 transitions between levels', () => {
    expect(bp.getTransition('A2')).toBeDefined()
    expect(bp.getTransition('B1')).toBeDefined()
    expect(bp.getTransition('B2')).toBeDefined()
    expect(bp.getTransition('C1')).toBeDefined()
  })

  it('has 4 transitions data array', () => {
    const json = bp.toJSON()
    expect(json.transitions.length).toBe(4)
  })

  it('has review intervals for all levels', () => {
    for (const level of ['A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]) {
      const intervals = bp.getReviewIntervals(level, 5)
      expect(intervals.length).toBeGreaterThan(0)
    }
  })

  it('has skill weights for all levels', () => {
    for (const level of ['A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]) {
      const w = bp.getSkillWeights(level)
      expect(w.grammar).toBeDefined()
    }
  })

  it('has skill domains for each level', () => {
    for (const level of ['A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]) {
      const road = bp.getRoadmap(level) as CefrLevelRoadmap
      expect(road.skillDomains.length).toBe(5)
    }
  })

  it('has concept ordering entries for each level', () => {
    for (const level of ['A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]) {
      const entries = bp.getConceptOrdering(level)
      expect(entries.length).toBeGreaterThanOrEqual(8)
    }
  })

  it('has boundaries between adjacent levels', () => {
    const json = bp.toJSON()
    expect(json.boundaries.length).toBe(20) // 4 transitions × 5 skills
  })

  it('progression hours increase monotonically', () => {
    const hours = ['A2', 'B1', 'B2', 'C1', 'C2'].map(l => bp.getEstimatedHours(l as CefrLevel))
    for (let i = 1; i < hours.length; i++) {
      expect(hours[i]).toBeGreaterThan(hours[i - 1])
    }
  })
})

// ── Validate ──

describe('Validate', () => {
  it('returns no issues for complete valid blueprint', () => {
    const bp = createDefaultBlueprint()
    const issues = bp.validate()
    const errors = issues.filter(i => i.type === 'error')
    expect(errors).toEqual([])
  })

  it('returns warning for missing transition when levels lack adjacency', () => {
    const data = makeBlueprintData({
      roadmap: [makeRoadmap(), makeRoadmap({ level: 'C2', label: 'Mastery', estimatedHours: 300 })],
      transitions: [],
    })
    const bp = new CurriculumBlueprint(data)
    const issues = bp.validate()
    expect(issues.some(i => i.message.includes('Missing transition'))).toBe(true)
  })

  it('reports error when concept ID not found in registry', () => {
    const bp = createDefaultBlueprint()
    const mockConceptReg = {
      has: () => false,
    } as unknown as ConceptRegistry
    const issues = bp.validate(mockConceptReg)
    expect(issues.some(i => i.type === 'error' && i.message.includes('not found in ConceptRegistry'))).toBe(true)
  })

  it('no concept ID errors when all concepts exist in registry', () => {
    const bp = createDefaultBlueprint()
    const knownConcepts = new Set<string>()
    for (const level of ['A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]) {
      const road = bp.getRoadmap(level) as CefrLevelRoadmap
      for (const entry of road.conceptOrdering) {
        knownConcepts.add(entry.conceptId)
      }
    }
    const mockConceptReg = {
      has: (id: string) => knownConcepts.has(id),
    } as unknown as ConceptRegistry
    const issues = bp.validate(mockConceptReg)
    expect(issues.filter(i => i.message.includes('not found in ConceptRegistry'))).toEqual([])
  })
})

// ── Module singleton ──

describe('Module singleton', () => {
  beforeEach(() => {
    resetCurriculumBlueprint()
  })

  it('initCurriculumBlueprint creates a new instance', () => {
    const bp = initCurriculumBlueprint()
    expect(bp).toBeInstanceOf(CurriculumBlueprint)
  })

  it('initCurriculumBlueprint with data creates custom instance', () => {
    const data = makeBlueprintData()
    const bp = initCurriculumBlueprint(data)
    expect(bp.toJSON().id).toBe('test-blueprint')
  })

  it('initCurriculumBlueprint without args creates default', () => {
    const bp = initCurriculumBlueprint()
    expect(bp.toJSON().id).toBe('cefr-default')
  })

  it('getCurriculumBlueprint returns the same instance after init', () => {
    const bp1 = initCurriculumBlueprint()
    const bp2 = getCurriculumBlueprint()
    expect(bp1).toBe(bp2)
  })

  it('getCurriculumBlueprint throws before init', () => {
    expect(() => getCurriculumBlueprint()).toThrow('not initialized')
  })

  it('hasCurriculumBlueprint returns true after init', () => {
    expect(hasCurriculumBlueprint()).toBe(false)
    initCurriculumBlueprint()
    expect(hasCurriculumBlueprint()).toBe(true)
  })

  it('resetCurriculumBlueprint clears the singleton', () => {
    initCurriculumBlueprint()
    expect(hasCurriculumBlueprint()).toBe(true)
    resetCurriculumBlueprint()
    expect(hasCurriculumBlueprint()).toBe(false)
  })

  it('resetCurriculumBlueprint allows re-init with new data', () => {
    initCurriculumBlueprint(makeBlueprintData({ id: 'first' }))
    resetCurriculumBlueprint()
    initCurriculumBlueprint(makeBlueprintData({ id: 'second' }))
    expect(getCurriculumBlueprint().toJSON().id).toBe('second')
  })
})

// ── Multiple levels ──

describe('Multiple levels', () => {
  it('getRoadmap returns correct levels with multi-level blueprint', () => {
    const bp = createDefaultBlueprint()
    const all = bp.getRoadmap() as CefrLevelRoadmap[]
    expect(all.length).toBe(5)
    expect(all.map(r => r.level)).toEqual(['A2', 'B1', 'B2', 'C1', 'C2'])
  })

  it('getProgressionPath returns levels in correct order', () => {
    const bp = createDefaultBlueprint()
    expect(bp.getProgressionPath()).toEqual(['A2', 'B1', 'B2', 'C1', 'C2'])
  })

  it('each level has unique concept ordering entry conceptIds', () => {
    const bp = createDefaultBlueprint()
    const allEntries = bp.getProgressionPath().flatMap(level => bp.getConceptOrdering(level))
    const ids = allEntries.map(e => e.conceptId)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
