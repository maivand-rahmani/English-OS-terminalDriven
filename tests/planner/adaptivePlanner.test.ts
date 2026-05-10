import { describe, it, expect, beforeEach } from 'vitest'
import { AdaptivePlanner, generateAdaptivePlan } from '../../src/core/planner/adaptivePlanner.js'
import type { PlanInput } from '../../src/core/planner/generate.js'
import { ConceptRegistry } from '../../src/core/content/conceptRegistry.js'
import type { Concept } from '../../src/core/content/conceptRegistry.js'
import { MasteryRegistry } from '../../src/core/content/masteryRegistry.js'
import { LessonConceptIndexer } from '../../src/core/content/conceptIndexer.js'
import { DifficultyTracker } from '../../src/core/planner/difficultyTracker.js'
import type { Lesson } from '../../src/core/content/schemas.js'
import type { Profile } from '../../src/core/schemas/profile.js'
import type { Progress, Mistake } from '../../src/core/schemas/progress.js'
import { defaultProgress } from '../../src/core/storage/defaults.js'

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

const makeProfile = (overrides?: Partial<Profile>): Profile => ({
  id: 'test-profile',
  displayName: 'Test',
  nativeLanguage: 'ru',
  targetLanguage: 'en',
  currentLevel: 'B1',
  skillLevels: { grammar: 'B1', vocabulary: 'B1', listening: 'A2', speaking: 'A2', writing: 'A2' },
  skillScores: { grammar: 50, vocabulary: 50, listening: 15, speaking: 15, writing: 30 },
  dailyGoalMinutes: 120,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
})

const makeMistake = (overrides?: Partial<Mistake>): Mistake => ({
  id: 'mistake-1',
  date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  track: 'grammar',
  level: 'B1',
  original: 'I have done it yesterday',
  correction: 'I did it yesterday',
  explanation: 'Use past simple with exact time',
  patternTags: [],
  severity: 'medium',
  resolved: false,
  ...overrides,
})

const makeLesson = (overrides?: Partial<Lesson> & { concepts?: string[] }): Lesson => ({
  id: 'test-lesson',
  title: 'Test Lesson',
  level: 'B1',
  track: 'grammar',
  estimatedMinutes: 15,
  tags: [],
  concepts: ['test-concept'],
  prerequisites: [],
  explanation: { english: 'Explanation' },
  examples: [{ english: 'Example' }],
  checklist: [{ id: 'c1', label: 'Check', required: true }],
  exercises: [{ id: 'e1', type: 'multiple-choice', prompt: 'Pick one' }],
  ...overrides,
})

const makeInput = (overrides?: Partial<PlanInput>): PlanInput => ({
  profile: makeProfile(),
  progress: defaultProgress(),
  sessions: [],
  mistakes: [],
  lessons: [],
  ...overrides,
})

const makeConcept = (overrides: Partial<Concept> & { id: string }): Concept => ({
  name: overrides.id,
  taxonomy: 'grammar/tenses',
  level: 'B1',
  prerequisites: [],
  reinforces: [],
  contrasts: [],
  difficulty: 5,
  ...overrides,
})

// ---------------------------------------------------------------------------
// describe: Legacy compatibility — no registries
// ---------------------------------------------------------------------------

describe('Legacy compatibility — no registries', () => {
  let planner: AdaptivePlanner

  beforeEach(() => {
    planner = new AdaptivePlanner()
  })

  it('generates a plan with review task when mistakes are due', () => {
    const mistakes = [makeMistake()]
    const plan = planner.generatePlan(makeInput({ mistakes }))
    expect(plan.tasks.some(t => t.type === 'review')).toBe(true)
  })

  it('generates a plan without review when no mistakes', () => {
    const plan = planner.generatePlan(makeInput())
    expect(plan.tasks.some(t => t.type === 'review')).toBe(false)
  })

  it('includes output task', () => {
    const plan = planner.generatePlan(makeInput())
    expect(plan.tasks.some(t => t.type === 'output')).toBe(true)
  })

  it('estimatedMinutes does not exceed dailyGoalMinutes', () => {
    const profile = makeProfile({ dailyGoalMinutes: 30 })
    const plan = planner.generatePlan(makeInput({ profile }))
    expect(plan.estimatedMinutes).toBeLessThanOrEqual(30)
  })

  it('adds practice tasks for grammar/vocabulary tracks', () => {
    const lessons = [
      makeLesson({ id: 'g1', track: 'grammar', concepts: ['concept-a'] }),
      makeLesson({ id: 'v1', track: 'vocabulary', concepts: ['concept-b'] }),
    ]
    const plan = planner.generatePlan(makeInput({ lessons }))
    const practiceTasks = plan.tasks.filter(t => t.type === 'practice')
    expect(practiceTasks.length).toBeGreaterThanOrEqual(2)
    expect(practiceTasks.some(t => t.track === 'grammar')).toBe(true)
    expect(practiceTasks.some(t => t.track === 'vocabulary')).toBe(true)
  })

  it('handles empty lessons array', () => {
    const plan = planner.generatePlan(makeInput({ lessons: [] }))
    expect(plan.tasks.some(t => t.type === 'output')).toBe(true)
    // Practice recall fallbacks still present
    expect(plan.tasks.some(t => t.type === 'practice')).toBe(true)
  })

  it('handles empty progress (default progress)', () => {
    const plan = planner.generatePlan(makeInput())
    expect(plan.estimatedMinutes).toBeGreaterThan(0)
  })
})

// ---------------------------------------------------------------------------
// describe: Prerequisite enforcement
// ---------------------------------------------------------------------------

describe('Prerequisite enforcement', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
  })

  it('excludes concepts whose prerequisites are not met in mastery', () => {
    // advanced-grammar requires basic-grammar, but basic-grammar has low mastery
    conceptReg.add(makeConcept({ id: 'advanced-grammar', prerequisites: ['basic-grammar'], taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'basic-grammar', prerequisites: [], taxonomy: 'grammar/tenses' }))

    masteryReg.upsert('basic-grammar', { mastery: 0.1, confidence: 0.3, difficulty: 5 })

    const lessons = [
      makeLesson({ id: 'advanced-lesson', concepts: ['advanced-grammar'], track: 'grammar' }),
      makeLesson({ id: 'basic-lesson', concepts: ['basic-grammar'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // Only basic-grammar should be selected (advanced-grammar excluded by prereq mastery check)
    expect(lessonTasks.length).toBe(1)
    expect(lessonTasks[0].lessonId).toBe('basic-lesson')
  })

  it('includes concepts whose prerequisites are met', () => {
    // advanced-grammar requires basic-grammar, and basic-grammar has sufficient mastery
    conceptReg.add(makeConcept({ id: 'advanced-grammar', prerequisites: ['basic-grammar'], taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'basic-grammar', prerequisites: [], taxonomy: 'grammar/tenses' }))

    masteryReg.upsert('basic-grammar', { mastery: 0.5, confidence: 0.5, difficulty: 5 })

    const lessons = [
      makeLesson({ id: 'advanced-lesson', concepts: ['advanced-grammar'], track: 'grammar' }),
      makeLesson({ id: 'basic-lesson', concepts: ['basic-grammar'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner({ interleavingEnabled: false })
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // Both concepts should have lesson tasks since prereqs are met
    expect(lessonTasks.length).toBe(2)
  })

  it('root concepts (no prerequisites) are always eligible', () => {
    conceptReg.add(makeConcept({ id: 'root-concept', prerequisites: [], taxonomy: 'grammar/tenses' }))

    const lessons = [makeLesson({ id: 'root-lesson', concepts: ['root-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    expect(plan.tasks.some(t => t.type === 'lesson' && t.lessonId === 'root-lesson')).toBe(true)
  })

  it('concept with prereq not in registry is excluded', () => {
    // advanced-grammar requires missing-concept which does NOT exist in conceptReg
    conceptReg.add(makeConcept({ id: 'advanced-grammar', prerequisites: ['missing-concept'], taxonomy: 'grammar/tenses' }))

    const lessons = [makeLesson({ id: 'advanced-lesson', concepts: ['advanced-grammar'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')
    // advanced-grammar has a prereq not in conceptReg → excluded, so no lesson tasks from gaps
    expect(lessonTasks.length).toBe(0)
  })

  it('behavior when conceptReg has concepts but no masteryReg — all prereqs considered met', () => {
    conceptReg.add(makeConcept({ id: 'concept-a', prerequisites: ['concept-b'], taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'concept-b', prerequisites: [], taxonomy: 'grammar/tenses' }))

    const lessons = [
      makeLesson({ id: 'lesson-a', concepts: ['concept-a'], track: 'grammar' }),
      makeLesson({ id: 'lesson-b', concepts: ['concept-b'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner({ interleavingEnabled: false })
    planner.setConceptRegistry(conceptReg)
    // No masteryReg set — prereqs only checked for existence in conceptReg
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // Without masteryReg, concept-a's prereq concept-b exists in conceptReg → considered met
    expect(lessonTasks.length).toBe(2)
  })
})

// ---------------------------------------------------------------------------
// describe: Mastery-aware planning
// ---------------------------------------------------------------------------

describe('Mastery-aware planning', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
  })

  it('prefers concepts with lower mastery scores', () => {
    conceptReg.add(makeConcept({ id: 'low-mastery', taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'high-mastery', taxonomy: 'grammar/tenses' }))

    masteryReg.upsert('low-mastery', { mastery: 0.1, confidence: 0.3 })
    masteryReg.upsert('high-mastery', { mastery: 0.7, confidence: 0.5 })

    const lessons = [
      makeLesson({ id: 'low-lesson', concepts: ['low-mastery'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // The low-mastery concept (mastery=0.1) should be preferred and appear in lessons
    expect(lessonTasks.some(t => t.conceptIds?.includes('low-mastery'))).toBe(true)
  })

  it('assigns "low mastery" reason to tasks', () => {
    conceptReg.add(makeConcept({ id: 'needs-practice', taxonomy: 'grammar/tenses' }))
    masteryReg.upsert('needs-practice', { mastery: 0.15, confidence: 0.3 })

    const lessons = [makeLesson({ id: 'np-lesson', concepts: ['needs-practice'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTask = plan.tasks.find(t => t.type === 'lesson')
    expect(lessonTask).toBeDefined()
    expect(lessonTask!.reason).toMatch(/low mastery/)
  })

  it('de-prioritizes concepts with mastery > 0.8', () => {
    conceptReg.add(makeConcept({ id: 'mastered-concept', taxonomy: 'grammar/tenses' }))
    masteryReg.upsert('mastered-concept', { mastery: 0.9, confidence: 0.8 })

    const lessons = [makeLesson({ id: 'mastered-lesson', concepts: ['mastered-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    // Concepts with mastery > 0.8 are filtered out by _analyzeConceptGaps
    expect(plan.tasks.some(t => t.type === 'lesson')).toBe(false)
  })

  it('handles concepts with null mastery (never practiced)', () => {
    conceptReg.add(makeConcept({ id: 'fresh-concept', taxonomy: 'grammar/tenses' }))
    // No masteryReg record for fresh-concept → mastery defaults to 0

    const lessons = [makeLesson({ id: 'fresh-lesson', concepts: ['fresh-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTask = plan.tasks.find(t => t.type === 'lesson')

    // Fresh concept (no record → mastery = 0) should be eligible
    // Reason uses "low mastery" since masteryReg instance is present
    expect(lessonTask).toBeDefined()
    expect(lessonTask!.conceptIds).toContain('fresh-concept')
    expect(lessonTask!.reason).toMatch(/low mastery/)
  })
})

// ---------------------------------------------------------------------------
// describe: Review prioritization
// ---------------------------------------------------------------------------

describe('Review prioritization', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry

  // Set up a masteryReg record that will be "due" (urgency >= 45)
  function makeDueConcept(id: string): void {
    masteryReg.upsert(id, {
      mastery: 0,
      confidence: 0,
      difficulty: 10,
      lastPracticedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    })
  }

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
  })

  it('includes review tasks when due concepts exist in masteryReg', () => {
    makeDueConcept('due-concept-a')

    const planner = new AdaptivePlanner()
    planner.setMasteryRegistry(masteryReg)

    const plan = planner.generatePlan(makeInput())
    const reviewTasks = plan.tasks.filter(t => t.type === 'review')
    expect(reviewTasks.length).toBeGreaterThanOrEqual(1)
  })

  it('review tasks have conceptIds and reason populated', () => {
    makeDueConcept('due-concept-b')

    const planner = new AdaptivePlanner()
    planner.setMasteryRegistry(masteryReg)

    const plan = planner.generatePlan(makeInput())
    const reviewTask = plan.tasks.find(t => t.type === 'review')
    expect(reviewTask).toBeDefined()
    expect(reviewTask!.conceptIds).toContain('due-concept-b')
    expect(reviewTask!.reason).toMatch(/review due/)
  })

  it('review tasks respect reviewRatioMax budget from daily goal', () => {
    // Create multiple due concepts each requiring ~10 min review
    makeDueConcept('due-c1')
    makeDueConcept('due-c2')
    makeDueConcept('due-c3')

    // Small daily goal → small review budget
    const profile = makeProfile({ dailyGoalMinutes: 20 })
    // reviewBudget = dailyGoal * reviewRatioMax = 20 * 0.4 = 8
    // Each review task min = ceil(urgency/10) ≈ 10, but min of 10 applies
    // With budget 8, only 0 or 1 task fits

    const planner = new AdaptivePlanner()
    planner.setMasteryRegistry(masteryReg)

    const plan = planner.generatePlan(makeInput({ profile }))
    const reviewTasks = plan.tasks.filter(t => t.type === 'review')
    const totalReviewMinutes = reviewTasks.reduce((s, t) => s + t.estimatedMinutes, 0)

    // Review minutes should not exceed the review budget
    expect(totalReviewMinutes).toBeLessThanOrEqual(Math.floor(20 * 0.4))
  })
})

// ---------------------------------------------------------------------------
// describe: Interleaving
// ---------------------------------------------------------------------------

describe('Interleaving', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
  })

  it('no two adjacent lesson tasks from same track when interleavingEnabled=true', () => {
    // Two concepts in grammar track → only first should pass interleaving
    conceptReg.add(makeConcept({ id: 'grammar-a', taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'grammar-b', taxonomy: 'grammar/tenses' }))

    const lessons = [
      makeLesson({ id: 'ga-lesson', concepts: ['grammar-a'], track: 'grammar' }),
      makeLesson({ id: 'gb-lesson', concepts: ['grammar-b'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner() // interleavingEnabled: true by default
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // With interleaving, only the first grammar lesson passes; second is blocked
    expect(lessonTasks.length).toBe(1)
    expect(lessonTasks.every(t => t.track === 'grammar')).toBe(true)
  })

  it('allows same-track adjacency when interleavingEnabled=false', () => {
    conceptReg.add(makeConcept({ id: 'grammar-a', taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'grammar-b', taxonomy: 'grammar/tenses' }))

    const lessons = [
      makeLesson({ id: 'ga-lesson', concepts: ['grammar-a'], track: 'grammar' }),
      makeLesson({ id: 'gb-lesson', concepts: ['grammar-b'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner({ interleavingEnabled: false })
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // Without interleaving, both grammar lessons should be selected
    expect(lessonTasks.length).toBe(2)
    expect(lessonTasks.every(t => t.track === 'grammar')).toBe(true)
  })

  it('handles single-track available — generates at least one lesson task', () => {
    conceptReg.add(makeConcept({ id: 'only-concept', taxonomy: 'grammar/tenses' }))

    const lessons = [makeLesson({ id: 'only-lesson', concepts: ['only-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner() // interleaving enabled
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // At least one lesson from the single available track
    expect(lessonTasks.length).toBe(1)
    expect(lessonTasks[0].track).toBe('grammar')
  })
})

// ---------------------------------------------------------------------------
// describe: Session balancing
// ---------------------------------------------------------------------------

describe('Session balancing', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer

  function makeDueConcept(id: string, masteryReg: MasteryRegistry): void {
    masteryReg.upsert(id, {
      mastery: 0,
      confidence: 0,
      difficulty: 10,
      lastPracticedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    })
  }

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
  })

  it('total estimatedMinutes does not exceed dailyGoalMinutes', () => {
    const profile = makeProfile({ dailyGoalMinutes: 30 })

    // Add a concept in each track to produce many tasks
    const concepts = [
      makeConcept({ id: 'c-grammar', taxonomy: 'grammar/tenses' }),
      makeConcept({ id: 'c-vocab', taxonomy: 'vocabulary/colors' }),
    ]
    for (const c of concepts) conceptReg.add(c)

    const lessons = [
      makeLesson({ id: 'grammar-lesson', concepts: ['c-grammar'], track: 'grammar' }),
      makeLesson({ id: 'vocab-lesson', concepts: ['c-vocab'], track: 'vocabulary' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ profile, lessons }))
    expect(plan.estimatedMinutes).toBeLessThanOrEqual(30)
  })

  it('includes mix of review/lesson/output tasks', () => {
    conceptReg.add(makeConcept({ id: 'mix-concept', taxonomy: 'grammar/tenses' }))
    makeDueConcept('mix-concept', masteryReg)

    const lessons = [makeLesson({ id: 'mix-lesson', concepts: ['mix-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const types = new Set(plan.tasks.map(t => t.type))

    // Concept-aware path produces review, lesson, and output (practice is V1-only)
    expect(types.has('review')).toBe(true)
    expect(types.has('lesson')).toBe(true)
    expect(types.has('output')).toBe(true)
  })

  it('caps total when daily goal is small', () => {
    const profile = makeProfile({ dailyGoalMinutes: 5 })

    conceptReg.add(makeConcept({ id: 'cap-concept', taxonomy: 'grammar/tenses' }))
    const lessons = [makeLesson({ id: 'cap-lesson', concepts: ['cap-concept'], track: 'grammar', estimatedMinutes: 20 })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ profile, lessons }))

    // estimatedMinutes should be capped at 5 (daily goal), not the sum of all tasks
    expect(plan.estimatedMinutes).toBe(5)
  })
})

// ---------------------------------------------------------------------------
// describe: Fatigue control
// ---------------------------------------------------------------------------

describe('Fatigue control', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
  })

  it('max fatigueTrackLimit tasks per track (default 2)', () => {
    // Three concepts in grammar track → only 2 should be selected
    conceptReg.add(makeConcept({ id: 'g1', taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'g2', taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'g3', taxonomy: 'grammar/tenses' }))

    const lessons = [
      makeLesson({ id: 'g1-lesson', concepts: ['g1'], track: 'grammar' }),
      makeLesson({ id: 'g2-lesson', concepts: ['g2'], track: 'grammar' }),
      makeLesson({ id: 'g3-lesson', concepts: ['g3'], track: 'grammar' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner({ interleavingEnabled: false })
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const grammarLessons = plan.tasks.filter(t => t.type === 'lesson' && t.track === 'grammar')

    // Max 2 grammar lessons (fatigueTrackLimit)
    expect(grammarLessons.length).toBeLessThanOrEqual(2)
  })

  it('max fatigueConceptLimit tasks per concept (default 2)', () => {
    // One concept that appears in multiple tracks (via different taxonomies)
    conceptReg.add(makeConcept({ id: 'shared-concept', taxonomy: 'grammar/tenses' }))
    conceptReg.add(makeConcept({ id: 'shared-concept', taxonomy: 'vocabulary/colors' }))

    const lessons = [
      makeLesson({ id: 'g-lesson', concepts: ['shared-concept'], track: 'grammar' }),
      makeLesson({ id: 'v-lesson', concepts: ['shared-concept'], track: 'vocabulary' }),
    ]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner({ interleavingEnabled: false })
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTasks = plan.tasks.filter(t => t.type === 'lesson')

    // Same concept appearing in multiple lessons should still work (concept count tracking)
    // Both grammar and vocab tracks have the same concept ID
    // fatigueConceptLimit=2 allows up to 2 tasks per concept
    expect(lessonTasks.length).toBeLessThanOrEqual(2)
  })
})

// ---------------------------------------------------------------------------
// describe: generateAdaptivePlan standalone function
// ---------------------------------------------------------------------------

describe('generateAdaptivePlan standalone function', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer
  let difficultyTracker: DifficultyTracker

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
    difficultyTracker = new DifficultyTracker()
  })

  it('works with deps object including registries', () => {
    conceptReg.add(makeConcept({ id: 'standalone-c', taxonomy: 'grammar/tenses' }))
    const lessons = [makeLesson({ id: 'sa-lesson', concepts: ['standalone-c'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const plan = generateAdaptivePlan(makeInput({ lessons }), {
      conceptReg,
      masteryReg,
      indexer,
      difficultyTracker,
    })

    expect(plan.tasks.some(t => t.type === 'lesson')).toBe(true)
    expect(plan.tasks.some(t => t.type === 'output')).toBe(true)
    expect(plan.estimatedMinutes).toBeGreaterThan(0)
  })

  it('works without any deps (graceful degradation)', () => {
    const plan = generateAdaptivePlan(makeInput())

    expect(plan.tasks.some(t => t.type === 'output')).toBe(true)
    expect(plan.estimatedMinutes).toBeGreaterThan(0)
  })

  it('works with conceptReg only (no masteryReg)', () => {
    conceptReg.add(makeConcept({ id: 'concept-only', taxonomy: 'grammar/tenses' }))
    const lessons = [makeLesson({ id: 'co-lesson', concepts: ['concept-only'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const plan = generateAdaptivePlan(makeInput({ lessons }), {
      conceptReg,
      indexer,
    })

    expect(plan.tasks.some(t => t.type === 'lesson')).toBe(true)
  })

  it('works with config override', () => {
    conceptReg.add(makeConcept({ id: 'config-c', taxonomy: 'grammar/tenses' }))
    const lessons = [makeLesson({ id: 'cfg-lesson', concepts: ['config-c'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const plan = generateAdaptivePlan(makeInput({ lessons }), {
      conceptReg,
      masteryReg,
      indexer,
      config: { interleavingEnabled: false, fatigueTrackLimit: 3 },
    })

    expect(plan.tasks.some(t => t.type === 'lesson')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// describe: Difficulty awareness
// ---------------------------------------------------------------------------

describe('Difficulty awareness', () => {
  let conceptReg: ConceptRegistry
  let masteryReg: MasteryRegistry
  let indexer: LessonConceptIndexer

  beforeEach(() => {
    conceptReg = new ConceptRegistry()
    masteryReg = new MasteryRegistry()
    indexer = new LessonConceptIndexer()
  })

  it('stamps difficulty when difficultyTracker provided', () => {
    conceptReg.add(makeConcept({ id: 'diff-concept', taxonomy: 'grammar/tenses' }))
    masteryReg.upsert('diff-concept', { mastery: 0.2 })

    const lessons = [makeLesson({ id: 'diff-lesson', concepts: ['diff-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const difficultyTracker = new DifficultyTracker()
    difficultyTracker.upsert('diff-concept', { difficulty: 7, successRate: 0.6, attempts: 5, lastSeenAt: null })

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)
    planner.setDifficultyTracker(difficultyTracker)

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTask = plan.tasks.find(t => t.type === 'lesson')
    expect(lessonTask).toBeDefined()
    expect(lessonTask!.difficulty).toBe(7)
  })

  it('skips difficulty when no difficultyTracker', () => {
    conceptReg.add(makeConcept({ id: 'no-diff-concept', taxonomy: 'grammar/tenses' }))
    masteryReg.upsert('no-diff-concept', { mastery: 0.2 })

    const lessons = [makeLesson({ id: 'no-diff-lesson', concepts: ['no-diff-concept'], track: 'grammar' })]
    indexer.build(lessons.map(l => ({ ...l, packId: 'test' })))

    const planner = new AdaptivePlanner()
    planner.setConceptRegistry(conceptReg)
    planner.setMasteryRegistry(masteryReg)
    planner.setIndexer(indexer)
    // No difficultyTracker set

    const plan = planner.generatePlan(makeInput({ lessons }))
    const lessonTask = plan.tasks.find(t => t.type === 'lesson')
    expect(lessonTask).toBeDefined()
    expect(lessonTask!.difficulty).toBeUndefined()
  })
})
