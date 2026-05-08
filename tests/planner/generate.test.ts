import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { generatePlan, savePlan, loadPlan } from '../../src/core/planner/generate.js'
import type { Profile } from '../../src/core/schemas/profile.js'
import type { Progress, Mistake } from '../../src/core/schemas/progress.js'
import type { Lesson } from '../../src/core/content/schemas.js'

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

const makeProgress = (overrides?: Partial<Progress>): Progress => ({
  skillScores: { grammar: 50, vocabulary: 50, listening: 15, speaking: 15, writing: 30 },
  completedTopics: ['b1-past-simple'],
  scoreEvents: [],
  lessonChecklistState: {},
  ...overrides,
})

const makeLesson = (overrides?: Partial<Lesson>): Lesson => ({
  id: 'b1-present-perfect',
  title: 'Present Perfect',
  level: 'B1',
  track: 'grammar',
  estimatedMinutes: 20,
  tags: [],
  prerequisites: [],
  explanation: { english: 'Test explanation' },
  examples: [],
  checklist: [],
  exercises: [],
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
  patternTags: ['past-simple-vs-present-perfect'],
  severity: 'high',
  resolved: false,
  ...overrides,
})

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('generatePlan', () => {
  describe('output task', () => {
    it('includes output task — generated plan always has at least one task with type output', () => {
      const profile = makeProfile()
      const progress = makeProgress()
      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons: [] })

      expect(plan.tasks.some((t) => t.type === 'output')).toBe(true)
    })
  })

  describe('lesson task', () => {
    it('includes lesson from weakest skill — plan includes a lesson task when uncompleted lessons exist', () => {
      const profile = makeProfile()
      const progress = makeProgress({ skillScores: { grammar: 50, vocabulary: 50, listening: 5, speaking: 5, writing: 30 } })
      const lessons = [
        makeLesson({ id: 'a2-listening-1', track: 'listening', level: 'A2' }),
        makeLesson({ id: 'b1-grammar-1', track: 'grammar', level: 'B1' }),
      ]

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons })

      const lessonTask = plan.tasks.find((t) => t.type === 'lesson')
      expect(lessonTask).toBeDefined()
      expect(lessonTask!.track).toBe('listening')
    })

    it('prefers review when mistakes due — plan includes a review task when getDueMistakes returns > 0 results', () => {
      const profile = makeProfile()
      const progress = makeProgress()
      const mistakes = [makeMistake()]
      const lessons = [makeLesson()]

      const plan = generatePlan({ profile, progress, sessions: [], mistakes, lessons })

      expect(plan.tasks.some((t) => t.type === 'review')).toBe(true)
    })

    it('skips review when no mistakes — plan has no review task with empty mistakes array', () => {
      const profile = makeProfile()
      const progress = makeProgress()
      const lessons = [makeLesson()]

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons })

      expect(plan.tasks.some((t) => t.type === 'review')).toBe(false)
    })

    it('does not include completed topics — plan lesson task should not be for a completed topic', () => {
      const profile = makeProfile()
      const progress = makeProgress({ completedTopics: ['b1-present-perfect'] })
      const lessons = [makeLesson({ id: 'b1-present-perfect' })]

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons })

      const lessonTask = plan.tasks.find((t) => t.type === 'lesson')
      expect(lessonTask).toBeUndefined()
    })

    it('skips main lesson when weakest track has none — but adds grammar and vocabulary practice tasks', () => {
      const profile = makeProfile({ skillScores: { grammar: 50, vocabulary: 50, listening: 5, speaking: 5, writing: 30 } })
      const progress = makeProgress()
      // weakest skill is listening (score 5), but no listening lessons
      const lessons = [makeLesson({ id: 'b1-grammar-1', track: 'grammar', level: 'B1' })]

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons })

      // No main lesson since weakest track has no uncompleted lessons
      const lessonTask = plan.tasks.find((t) => t.type === 'lesson')
      expect(lessonTask).toBeUndefined()

      // But grammar practice is still present (has lessons)
      const grammarPractice = plan.tasks.find(
        (t) => t.type === 'practice' && t.track === 'grammar',
      )
      expect(grammarPractice).toBeDefined()
      expect(grammarPractice!.lessonId).toBe('b1-grammar-1')

      // Vocabulary practice falls back to recall prompt (no vocab lessons)
      const vocabPractice = plan.tasks.find(
        (t) => t.type === 'practice' && t.track === 'vocabulary',
      )
      expect(vocabPractice).toBeDefined()
    })

    it('output only when no lessons — when lessons array is empty, plan has output but no lesson tasks', () => {
      const profile = makeProfile()
      const progress = makeProgress()

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons: [] })

      expect(plan.tasks.some((t) => t.type === 'output')).toBe(true)
      expect(plan.tasks.some((t) => t.type === 'lesson')).toBe(false)
    })
  })

  describe('estimated minutes', () => {
    it('estimated minutes positive — plan.estimatedMinutes > 0', () => {
      const profile = makeProfile()
      const progress = makeProgress()

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons: [] })

      expect(plan.estimatedMinutes).toBeGreaterThan(0)
    })

    it('estimated minutes within goal — plan.estimatedMinutes <= profile.dailyGoalMinutes', () => {
      const profile = makeProfile({ dailyGoalMinutes: 120 })
      const progress = makeProgress()

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons: [] })

      expect(plan.estimatedMinutes).toBeLessThanOrEqual(profile.dailyGoalMinutes)
    })
  })

  describe('plan date', () => {
    it('plan date matches today — plan.date matches current date', () => {
      const profile = makeProfile()
      const progress = makeProgress()
      const todayStr = new Date().toISOString().slice(0, 10)

      const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons: [] })

      expect(plan.date).toBe(todayStr)
    })
  })
})

// ---------------------------------------------------------------------------
// Persistence tests (require temp directory)
// ---------------------------------------------------------------------------

describe('savePlan and loadPlan', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'planner-test-'))
  })

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true })
  })

  it('savePlan and loadPlan round-trip', async () => {
    const profile = makeProfile()
    const progress = makeProgress()
    const lesson = makeLesson()
    const plan = generatePlan({ profile, progress, sessions: [], mistakes: [], lessons: [lesson] })

    await savePlan(tempDir, plan)
    const loaded = await loadPlan(tempDir)

    expect(loaded).not.toBeNull()
    expect(loaded!.date).toBe(plan.date)
    expect(loaded!.tasks.length).toBe(plan.tasks.length)
  })

  it('loadPlan returns null when no plan.json exists', async () => {
    const loaded = await loadPlan(tempDir)
    expect(loaded).toBeNull()
  })
})