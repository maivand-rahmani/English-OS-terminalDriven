import { describe, it, expect } from 'vitest'
import { CurriculumBlueprint } from '../../src/core/content/curriculumBlueprint.js'
import type {
  CurriculumBlueprintData,
  SkillBoundary,
  ConceptOrderingEntry,
  SkillDomain,
} from '../../src/core/content/curriculumBlueprint.js'
import { ConceptRegistry } from '../../src/core/content/conceptRegistry.js'
import type { Concept } from '../../src/core/content/conceptRegistry.js'
import { LessonConceptIndexer } from '../../src/core/content/conceptIndexer.js'
import { ExerciseTemplateRegistry } from '../../src/core/content/exerciseTemplates.js'
import type { Lesson } from '../../src/core/content/schemas.js'
import {
  validateCurriculumAlignment,
  checkConceptCoverage,
  checkLevelBoundaries,
  getRecommendedActions,
  validateExerciseTemplateAlignment,
} from '../../src/core/content/curriculumValidator.js'
import type { CurriculumAlignmentReport } from '../../src/core/content/curriculumValidator.js'
import type { CefrLevel } from '../../src/core/schemas/common.js'

// ── Helpers ──

function makeConcept(overrides?: Partial<Concept>): Concept {
  return {
    id: 'a2-present-simple',
    name: 'Present Simple',
    taxonomy: 'grammar/verb-tense/present-simple',
    level: 'A2',
    prerequisites: [],
    reinforces: [],
    contrasts: [],
    difficulty: 2,
    ...overrides,
  }
}

function makeSkillDomain(overrides?: Partial<SkillDomain>): SkillDomain {
  return {
    skill: 'grammar',
    competencies: ['Present simple usage'],
    keyDescriptors: ['Basic tense understanding'],
    ...overrides,
  }
}

function makeBlueprintData(overrides?: Partial<CurriculumBlueprintData>): CurriculumBlueprintData {
  return {
    id: 'test-blueprint',
    version: '1.0.0',
    roadmap: [
      {
        level: 'A2',
        label: 'Elementary',
        description: 'Test A2 level',
        skillDomains: [makeSkillDomain()],
        conceptOrdering: [
          { conceptId: 'a2-present-simple', order: 0, requiredForLevelUp: true, reviewPriority: 'core' },
          { conceptId: 'a2-greetings', order: 1, requiredForLevelUp: false, reviewPriority: 'important' },
        ],
        estimatedHours: 40,
      },
    ],
    boundaries: [],
    transitions: [],
    reviewIntervals: [],
    skillWeights: [],
    ...overrides,
  }
}

function makeTwoLevelBlueprintData(): CurriculumBlueprintData {
  return {
    id: 'test-blueprint',
    version: '1.0.0',
    roadmap: [
      {
        level: 'A2',
        label: 'Elementary',
        description: 'Test A2 level',
        skillDomains: [makeSkillDomain()],
        conceptOrdering: [
          { conceptId: 'a2-present-simple', order: 0, requiredForLevelUp: true, reviewPriority: 'core' },
          { conceptId: 'a2-greetings', order: 1, requiredForLevelUp: false, reviewPriority: 'important' },
        ],
        estimatedHours: 40,
      },
      {
        level: 'B1',
        label: 'Threshold',
        description: 'Test B1 level',
        skillDomains: [makeSkillDomain()],
        conceptOrdering: [
          { conceptId: 'b1-present-perfect', order: 0, requiredForLevelUp: true, reviewPriority: 'core' },
        ],
        estimatedHours: 60,
      },
    ],
    boundaries: [
      {
        skill: 'grammar',
        fromLevel: 'A2',
        toLevel: 'B1',
        distinguishingFeatures: ['Moving to complex tenses'],
        newCompetencies: ['Present perfect usage'],
      },
    ],
    transitions: [
      {
        fromLevel: 'A2',
        toLevel: 'B1',
        masteryThreshold: 0.75,
        requiredConcepts: ['a2-present-simple'],
        minimumPracticeHours: 40,
        minDays: 30,
        recommendedDays: 60,
      },
    ],
    reviewIntervals: [
      {
        level: 'A2',
        difficultyMin: 1,
        difficultyMax: 3,
        intervals: [1, 4, 8],
        decayFactor: 0.6,
      },
    ],
    skillWeights: [
      {
        level: 'A2',
        weights: { grammar: 0.3, vocabulary: 0.25, listening: 0.2, speaking: 0.15, writing: 0.1 },
        focusAreas: ['grammar', 'vocabulary'],
      },
    ],
  }
}

type LessonWithPack = Lesson & { packId: string }

function makeLesson(id: string, overrides?: Partial<LessonWithPack>): LessonWithPack {
  return {
    id,
    title: `Lesson ${id}`,
    level: 'A2',
    track: 'grammar',
    estimatedMinutes: 15,
    tags: [],
    concepts: [],
    prerequisites: [],
    explanation: { english: 'Test explanation' },
    examples: [],
    checklist: [],
    exercises: [],
    packId: 'test-pack',
    ...overrides,
  }
}

function buildRegistryWithConcepts(concepts: Array<{ id: string; level: CefrLevel; taxonomy?: string }>): ConceptRegistry {
  const reg = new ConceptRegistry()
  for (const c of concepts) {
    reg.add(
      makeConcept({ id: c.id, level: c.level, taxonomy: c.taxonomy ?? `grammar/${c.id}` }),
    )
  }
  return reg
}

// ── validateCurriculumAlignment ──

describe('validateCurriculumAlignment', () => {
  it('reports no gaps for perfectly aligned blueprint', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
    ])

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    expect(report.gaps).toHaveLength(0)
    expect(report.coverage.perLevel['A2'].totalConcepts).toBe(2)
    expect(report.coverage.perLevel['A2'].coveredConcepts).toBe(2)
    expect(report.coverage.perLevel['A2'].ratio).toBe(1)
  })

  it('detects missing concepts', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = new ConceptRegistry() // empty

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    const missingGaps = report.gaps.filter(g => g.type === 'missing-concept')
    expect(missingGaps.length).toBeGreaterThanOrEqual(2)
    expect(missingGaps[0].conceptId).toBe('a2-present-simple')
    expect(missingGaps[0].level).toBe('A2')
  })

  it('detects uncovered concepts when indexer provided', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
    ])

    const indexer = new LessonConceptIndexer()
    indexer.build([]) // empty — no lessons cover any concept

    const report = validateCurriculumAlignment(blueprint, conceptReg, indexer)

    const uncovered = report.gaps.filter(g => g.type === 'uncovered-concept')
    expect(uncovered.length).toBe(2)
    expect(uncovered[0].conceptId).toBe('a2-present-simple')
  })

  it('reports level mismatches between blueprint and registry', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'B1' }, // wrong level
      { id: 'a2-greetings', level: 'A2' },
    ])

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    const mismatches = report.gaps.filter(g => g.type === 'level-mismatch')
    expect(mismatches).toHaveLength(1)
    expect(mismatches[0].conceptId).toBe('a2-present-simple')
    expect(mismatches[0].message).toContain('B1')
  })

  it('handles empty blueprint', () => {
    const data = makeBlueprintData({ roadmap: [] })
    const blueprint = new CurriculumBlueprint(data)
    const conceptReg = new ConceptRegistry()

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    expect(report.gaps).toHaveLength(0)
    expect(Object.keys(report.coverage.perLevel)).toHaveLength(0)
  })

  it('handles empty concept registry', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = new ConceptRegistry()

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    const missingGaps = report.gaps.filter(g => g.type === 'missing-concept')
    expect(missingGaps).toHaveLength(2)
  })

  it('detects ordering conflicts', () => {
    const data = makeBlueprintData({
      roadmap: [
        {
          level: 'A2',
          label: 'Elementary',
          description: 'Test',
          skillDomains: [makeSkillDomain()],
          conceptOrdering: [
            { conceptId: 'a2-present-simple', order: 0, requiredForLevelUp: true, reviewPriority: 'core' },
            { conceptId: 'a2-greetings', order: 0, requiredForLevelUp: false, reviewPriority: 'important' }, // same order!
          ],
          estimatedHours: 40,
        },
      ],
    })
    const blueprint = new CurriculumBlueprint(data)
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
    ])

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    const orderConflicts = report.gaps.filter(g => g.type === 'ordering-conflict')
    expect(orderConflicts).toHaveLength(1)
    expect(orderConflicts[0].message).toContain('same order')
  })

  it('computes per-level coverage correctly', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
    ])

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    expect(report.coverage.perLevel['A2'].totalConcepts).toBe(2)
    expect(report.coverage.perLevel['A2'].coveredConcepts).toBe(2)
    expect(report.coverage.perLevel['A2'].ratio).toBeCloseTo(1)
  })

  it('handles blueprint with multiple levels', () => {
    const data = makeTwoLevelBlueprintData()
    const blueprint = new CurriculumBlueprint(data)
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
      { id: 'b1-present-perfect', level: 'B1' },
    ])

    const report = validateCurriculumAlignment(blueprint, conceptReg)

    expect(report.gaps).toHaveLength(0)
    expect(report.coverage.perLevel['A2'].totalConcepts).toBe(2)
    expect(report.coverage.perLevel['B1'].totalConcepts).toBe(1)
    expect(report.coverage.perLevel['B1'].ratio).toBe(1)
  })

  it('handles indexer with partial coverage', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
    ])

    const indexer = new LessonConceptIndexer()
    indexer.build([makeLesson('l1', { concepts: ['a2-present-simple'] })])

    const report = validateCurriculumAlignment(blueprint, conceptReg, indexer)

    const uncovered = report.gaps.filter(g => g.type === 'uncovered-concept')
    expect(uncovered).toHaveLength(1)
    expect(uncovered[0].conceptId).toBe('a2-greetings')

    expect(report.coverage.perLevel['A2'].totalConcepts).toBe(2)
    expect(report.coverage.perLevel['A2'].coveredConcepts).toBe(1)
    expect(report.coverage.perLevel['A2'].ratio).toBe(0.5)
  })
})

// ── checkConceptCoverage ──

describe('checkConceptCoverage', () => {
  it('computes correct per-level coverage', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const indexer = new LessonConceptIndexer()
    indexer.build([
      makeLesson('l1', { concepts: ['a2-present-simple'] }),
    ])

    const result = checkConceptCoverage(blueprint, indexer)

    expect(result.perLevel['A2'].totalConcepts).toBe(2)
    expect(result.perLevel['A2'].coveredConcepts).toBe(1)
    expect(result.perLevel['A2'].ratio).toBeCloseTo(0.5)
  })

  it('returns zeros for empty indexer', () => {
    const blueprint = new CurriculumBlueprint(makeBlueprintData())
    const indexer = new LessonConceptIndexer()
    indexer.build([])

    const result = checkConceptCoverage(blueprint, indexer)

    expect(result.perLevel['A2'].totalConcepts).toBe(2)
    expect(result.perLevel['A2'].coveredConcepts).toBe(0)
    expect(result.perLevel['A2'].ratio).toBe(0)
  })

  it('handles empty blueprint', () => {
    const data = makeBlueprintData({ roadmap: [] })
    const blueprint = new CurriculumBlueprint(data)
    const indexer = new LessonConceptIndexer()
    indexer.build([])

    const result = checkConceptCoverage(blueprint, indexer)

    expect(Object.keys(result.perLevel)).toHaveLength(0)
    for (const skill of ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']) {
      expect(result.perSkill[skill].totalConcepts).toBe(0)
      expect(result.perSkill[skill].ratio).toBe(0)
    }
  })
})

// ── checkLevelBoundaries ──

describe('checkLevelBoundaries', () => {
  it('returns no issues for valid boundaries', () => {
    const data = makeTwoLevelBlueprintData()
    // Put actual concept IDs in newCompetencies
    data.boundaries = [
      {
        skill: 'grammar',
        fromLevel: 'A2',
        toLevel: 'B1',
        distinguishingFeatures: ['a2-present-simple'],
        newCompetencies: ['a2-greetings'],
      },
    ]
    data.roadmap = data.roadmap.map(r => ({
      ...r,
      skillDomains: [makeSkillDomain()],
    }))

    const blueprint = new CurriculumBlueprint(data)
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'a2-greetings', level: 'A2' },
      { id: 'b1-present-perfect', level: 'B1' },
    ])

    const issues = checkLevelBoundaries(blueprint, conceptReg)
    expect(issues).toEqual([])
  })

  it('detects concepts at wrong levels', () => {
    const data = makeTwoLevelBlueprintData()
    data.boundaries = [
      {
        skill: 'grammar',
        fromLevel: 'A2',
        toLevel: 'B1',
        distinguishingFeatures: ['a2-present-simple'],
        newCompetencies: ['c1-advanced-concept'], // C1 concept in A2-B1 boundary
      },
    ]
    const blueprint = new CurriculumBlueprint(data)
    const conceptReg = buildRegistryWithConcepts([
      { id: 'a2-present-simple', level: 'A2' },
      { id: 'c1-advanced-concept', level: 'C1' },
    ])

    const issues = checkLevelBoundaries(blueprint, conceptReg)
    expect(issues).toHaveLength(1)
    expect(issues[0]).toContain('C1')
    expect(issues[0]).toContain('A2')
    expect(issues[0]).toContain('B1')
  })
})

// ── getRecommendedActions ──

describe('getRecommendedActions', () => {
  it('generates actions for uncovered concepts', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [{ type: 'uncovered-concept', conceptId: 'a2-present-simple', level: 'A2', message: 'No lessons' }],
      coverage: { perLevel: {}, perSkill: {} },
      levelBoundaryIssues: [],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('Create lessons'))).toBe(true)
    expect(actions.some(a => a.includes('a2-present-simple'))).toBe(true)
  })

  it('generates actions for missing concepts', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [{ type: 'missing-concept', conceptId: 'a2-present-simple', level: 'A2', message: 'Not found' }],
      coverage: { perLevel: {}, perSkill: {} },
      levelBoundaryIssues: [],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('Add'))).toBe(true)
    expect(actions.some(a => a.includes('a2-present-simple'))).toBe(true)
  })

  it('generates no-action message when report has no gaps', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [],
      coverage: {
        perLevel: { A2: { totalConcepts: 2, coveredConcepts: 2, ratio: 1 } },
        perSkill: {},
      },
      levelBoundaryIssues: [],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('no action required'))).toBe(true)
  })

  it('generates actions for ordering conflicts', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [{ type: 'ordering-conflict', conceptId: 'a, b', level: 'A2', message: 'duplicate order' }],
      coverage: { perLevel: {}, perSkill: {} },
      levelBoundaryIssues: [],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('ordering conflict'))).toBe(true)
  })

  it('generates actions for level mismatches', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [{ type: 'level-mismatch', conceptId: 'a2-present-simple', level: 'A2', message: 'level mismatch' }],
      coverage: { perLevel: {}, perSkill: {} },
      levelBoundaryIssues: [],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('level mismatch'))).toBe(true)
  })

  it('generates actions for low coverage', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [],
      coverage: {
        perLevel: {
          A2: { totalConcepts: 10, coveredConcepts: 3, ratio: 0.3 },
        },
        perSkill: {},
      },
      levelBoundaryIssues: [],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('Increase lesson coverage'))).toBe(true)
    expect(actions.some(a => a.includes('30%'))).toBe(true)
  })

  it('generates actions for level boundary issues', () => {
    const report: CurriculumAlignmentReport = {
      gaps: [],
      coverage: { perLevel: {}, perSkill: {} },
      levelBoundaryIssues: ['Concept at wrong level in boundary'],
      recommendedActions: [],
    }

    const actions = getRecommendedActions(report)
    expect(actions.some(a => a.includes('level boundary'))).toBe(true)
  })
})

// ── validateExerciseTemplateAlignment ──

describe('validateExerciseTemplateAlignment', () => {
  it('reports no issues for aligned templates', () => {
    const templateReg = new ExerciseTemplateRegistry()
    templateReg.defineTemplate({
      id: 'mcq-test',
      name: 'Test MCQ',
      exerciseType: 'multiple-choice',
      description: 'Test template',
      parameters: [
        { name: 'prompt', type: 'string', required: true, description: 'The prompt' },
      ],
      instructions: [{ language: 'en', text: 'Test: {{prompt}}' }],
      skillAffinity: { grammar: 0.8, vocabulary: 0.2, listening: 0.1, speaking: 0.1, writing: 0.1 },
      difficultyBase: 5,
      tags: [],
    })

    const conceptReg = new ConceptRegistry()

    const issues = validateExerciseTemplateAlignment(templateReg, conceptReg)
    expect(issues).toHaveLength(0)
  })

  it('detects missing concept references in templates', () => {
    const templateReg = new ExerciseTemplateRegistry()
    templateReg.defineTemplate({
      id: 'mcq-test',
      name: 'Test MCQ',
      exerciseType: 'multiple-choice',
      description: 'Test template',
      parameters: [
        { name: 'prompt', type: 'string', required: true, description: 'The prompt' },
      ],
      instructions: [{ language: 'en', text: 'Test: {{prompt}}' }],
      skillAffinity: { grammar: 0.8, vocabulary: 0.2, listening: 0.1, speaking: 0.1, writing: 0.1 },
      difficultyBase: 5,
      tags: ['nonexistent-concept'],
    })

    const conceptReg = new ConceptRegistry()

    const issues = validateExerciseTemplateAlignment(templateReg, conceptReg)
    expect(issues).toHaveLength(1)
    expect(issues[0].type).toBe('warning')
    expect(issues[0].message).toContain('nonexistent-concept')
  })

  it('handles empty template registry', () => {
    const templateReg = new ExerciseTemplateRegistry()
    const conceptReg = new ConceptRegistry()

    const issues = validateExerciseTemplateAlignment(templateReg, conceptReg)
    expect(issues).toHaveLength(0)
  })

  it('handles empty concept registry', () => {
    const templateReg = new ExerciseTemplateRegistry()
    templateReg.defineTemplate({
      id: 'mcq-test',
      name: 'Test MCQ',
      exerciseType: 'multiple-choice',
      description: 'Test template',
      parameters: [
        { name: 'prompt', type: 'string', required: true, description: 'The prompt' },
      ],
      instructions: [{ language: 'en', text: 'Test: {{prompt}}' }],
      skillAffinity: { grammar: 0.8, vocabulary: 0.2, listening: 0.1, speaking: 0.1, writing: 0.1 },
      difficultyBase: 5,
      tags: ['tag-a', 'tag-b'],
    })

    const conceptReg = new ConceptRegistry()

    const issues = validateExerciseTemplateAlignment(templateReg, conceptReg)
    expect(issues).toHaveLength(2)
    expect(issues.every(i => i.type === 'warning')).toBe(true)
  })
})
