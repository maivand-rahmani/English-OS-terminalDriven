import { describe, it, expect, beforeEach } from 'vitest'
import {
  LessonStandards,
  StandardRuleSchema,
  StandardViolationSchema,
  LessonValidationResultSchema,
  resetLessonStandards,
  initLessonStandards,
  getLessonStandards,
  hasLessonStandards,
} from '../../src/core/content/lessonStandards.js'
import type { StandardRule } from '../../src/core/content/lessonStandards.js'
import type { Lesson } from '../../src/core/content/schemas.js'

function makeLesson(overrides?: Record<string, unknown>): Lesson {
  return {
    id: 'test-lesson-1',
    title: 'Test Lesson',
    level: 'B1',
    track: 'grammar',
    estimatedMinutes: 30,
    tags: ['test'],
    concepts: ['grammar-tenses'],
    prerequisites: [],
    explanation: { english: 'Test explanation' },
    examples: [
      { english: 'Example 1' },
      { english: 'Example 2' },
      { english: 'Example 3' },
    ],
    checklist: [{ id: 'c1', label: 'Check 1', required: true }],
    exercises: [
      { id: 'ex1', type: 'multiple-choice', prompt: 'Ex 1', difficulty: 1 },
      { id: 'ex2', type: 'fill-blank', prompt: 'Ex 2', difficulty: 2 },
      { id: 'ex3', type: 'rewrite', prompt: 'Ex 3', difficulty: 3 },
      { id: 'ex4', type: 'translate', prompt: 'Ex 4', difficulty: 4 },
      { id: 'ex5', type: 'multiple-choice', prompt: 'Ex 5', difficulty: 5 },
    ],
    productionTask: {
      id: 'pt1',
      mode: 'speaking',
      prompt: 'Speak about your daily routine',
      feedbackRubric: ['Clarity', 'Accuracy'],
    },
    commonMistakes: [
      { pattern: 'Incorrect word order', correction: 'Correct the word order' },
    ],
    ...overrides,
  } as Lesson
}

describe('StandardRuleSchema', () => {
  it('validates a valid standard rule', () => {
    const result = StandardRuleSchema.safeParse({
      id: 'min-5-exercises',
      field: 'exercises',
      operator: 'min',
      value: 5,
      severity: 'error',
      message: 'Test message',
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing id', () => {
    const result = StandardRuleSchema.safeParse({
      field: 'exercises',
      operator: 'min',
      value: 5,
      severity: 'error',
      message: 'Test',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid operator', () => {
    const result = StandardRuleSchema.safeParse({
      id: 'test',
      field: 'exercises',
      operator: 'invalid',
      value: 5,
      severity: 'error',
      message: 'Test',
    })
    expect(result.success).toBe(false)
  })
})

describe('StandardViolationSchema', () => {
  it('validates a valid violation', () => {
    const result = StandardViolationSchema.safeParse({
      ruleId: 'min-5-exercises',
      lessonId: 'lesson-1',
      field: 'exercises',
      message: 'Test violation',
      severity: 'error',
    })
    expect(result.success).toBe(true)
  })

  it('rejects empty ruleId', () => {
    const result = StandardViolationSchema.safeParse({
      ruleId: '',
      lessonId: 'lesson-1',
      field: 'exercises',
      message: 'Test',
      severity: 'error',
    })
    expect(result.success).toBe(false)
  })
})

describe('LessonValidationResultSchema', () => {
  it('validates a valid result', () => {
    const result = LessonValidationResultSchema.safeParse({
      valid: true,
      errors: [],
      warnings: [],
      stats: {
        totalLessons: 5,
        passed: 3,
        failed: 2,
        totalErrors: 1,
        totalWarnings: 2,
      },
    })
    expect(result.success).toBe(true)
  })
})

describe('LessonStandards — default rules', () => {
  it('has all 7 default rules', () => {
    const standards = new LessonStandards()
    const rules = standards.getRules()
    expect(rules).toHaveLength(7)
  })

  it('defaults have correct IDs and structure', () => {
    const standards = new LessonStandards()
    const ruleIds = standards.getRules().map(r => r.id)
    expect(ruleIds).toContain('min-5-exercises')
    expect(ruleIds).toContain('min-3-examples')
    expect(ruleIds).toContain('required-production-task')
    expect(ruleIds).toContain('required-common-mistakes')
    expect(ruleIds).toContain('required-concept-refs')
    expect(ruleIds).toContain('required-estimated-duration')
    expect(ruleIds).toContain('required-difficulty-spread')
  })

  it('getDefaults returns instance with all 7 rules', () => {
    const defaults = LessonStandards.getDefaults()
    expect(defaults.getRules()).toHaveLength(7)
  })
})

describe('LessonStandards — validateLesson individual violations', () => {
  it('min-5-exercises: lesson with 4 exercises produces 1 error', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({
      exercises: [
        { id: 'ex1', type: 'multiple-choice', prompt: 'Ex 1', difficulty: 1 },
        { id: 'ex2', type: 'fill-blank', prompt: 'Ex 2', difficulty: 2 },
        { id: 'ex3', type: 'rewrite', prompt: 'Ex 3', difficulty: 3 },
        { id: 'ex4', type: 'translate', prompt: 'Ex 4', difficulty: 4 },
      ],
    })
    const violations = standards.validateLesson(lesson)
    const exerciseViolations = violations.filter(v => v.ruleId === 'min-5-exercises')
    expect(exerciseViolations).toHaveLength(1)
    expect(exerciseViolations[0].severity).toBe('error')
  })

  it('min-3-examples: lesson with 2 examples produces 1 error', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({
      examples: [
        { english: 'Example 1' },
        { english: 'Example 2' },
      ],
    })
    const violations = standards.validateLesson(lesson)
    const exampleViolations = violations.filter(v => v.ruleId === 'min-3-examples')
    expect(exampleViolations).toHaveLength(1)
    expect(exampleViolations[0].severity).toBe('error')
  })

  it('required-production-task: lesson with no productionTask produces 1 warning', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({ productionTask: undefined })
    const violations = standards.validateLesson(lesson)
    const ptViolations = violations.filter(v => v.ruleId === 'required-production-task')
    expect(ptViolations).toHaveLength(1)
    expect(ptViolations[0].severity).toBe('warning')
  })

  it('required-common-mistakes: lesson with no commonMistakes produces 1 warning', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({ commonMistakes: undefined })
    const violations = standards.validateLesson(lesson)
    const cmViolations = violations.filter(v => v.ruleId === 'required-common-mistakes')
    expect(cmViolations).toHaveLength(1)
    expect(cmViolations[0].severity).toBe('warning')
  })

  it('required-concept-refs: lesson with empty concepts produces 1 error', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({ concepts: [] })
    const violations = standards.validateLesson(lesson)
    const conceptViolations = violations.filter(v => v.ruleId === 'required-concept-refs')
    expect(conceptViolations).toHaveLength(1)
    expect(conceptViolations[0].severity).toBe('error')
  })

  it('required-estimated-duration: lesson with estimatedMinutes=0 produces 1 error', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({ estimatedMinutes: 0 })
    const violations = standards.validateLesson(lesson)
    const durationViolations = violations.filter(v => v.ruleId === 'required-estimated-duration')
    expect(durationViolations).toHaveLength(1)
    expect(durationViolations[0].severity).toBe('error')
  })

  it('required-difficulty-spread: lesson with all exercises at difficulty 1 produces 1 warning', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({
      exercises: [
        { id: 'ex1', type: 'multiple-choice', prompt: 'Ex 1', difficulty: 1 },
        { id: 'ex2', type: 'fill-blank', prompt: 'Ex 2', difficulty: 1 },
        { id: 'ex3', type: 'rewrite', prompt: 'Ex 3', difficulty: 1 },
        { id: 'ex4', type: 'translate', prompt: 'Ex 4', difficulty: 1 },
        { id: 'ex5', type: 'multiple-choice', prompt: 'Ex 5', difficulty: 1 },
      ],
    })
    const violations = standards.validateLesson(lesson)
    const spreadViolations = violations.filter(v => v.ruleId === 'required-difficulty-spread')
    expect(spreadViolations).toHaveLength(1)
    expect(spreadViolations[0].severity).toBe('warning')
  })

  it('lesson with 4 exercises AND no productionTask produces 2 violations', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({
      exercises: [
        { id: 'ex1', type: 'multiple-choice', prompt: 'Ex 1', difficulty: 1 },
        { id: 'ex2', type: 'fill-blank', prompt: 'Ex 2', difficulty: 2 },
        { id: 'ex3', type: 'rewrite', prompt: 'Ex 3', difficulty: 3 },
        { id: 'ex4', type: 'translate', prompt: 'Ex 4', difficulty: 4 },
      ],
      productionTask: undefined,
    })
    const violations = standards.validateLesson(lesson)
    expect(violations.length).toBeGreaterThanOrEqual(2)
  })
})

describe('LessonStandards — validateLesson passing', () => {
  it('lesson meeting all rules produces zero violations', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson()
    const violations = standards.validateLesson(lesson)
    expect(violations).toHaveLength(0)
  })

  it('validateLesson returns violations with correct lessonId', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({ concepts: [] })
    const violations = standards.validateLesson(lesson)
    for (const v of violations) {
      expect(v.lessonId).toBe('test-lesson-1')
    }
  })
})

describe('LessonStandards — validateLessons batch', () => {
  it('returns valid=true when all lessons pass', () => {
    const standards = new LessonStandards()
    const lessons = [makeLesson({ id: 'a' }), makeLesson({ id: 'b' })]
    const result = standards.validateLessons(lessons)
    expect(result.valid).toBe(true)
    expect(result.stats.passed).toBe(2)
    expect(result.stats.failed).toBe(0)
    expect(result.stats.totalLessons).toBe(2)
  })

  it('returns valid=false when some lessons fail', () => {
    const standards = new LessonStandards()
    const lessons = [
      makeLesson({ id: 'a' }),
      makeLesson({ id: 'b', concepts: [] }),
      makeLesson({ id: 'c', exercises: [
        { id: 'ex1', type: 'multiple-choice', prompt: 'Ex 1', difficulty: 1 },
        { id: 'ex2', type: 'fill-blank', prompt: 'Ex 2', difficulty: 2 },
        { id: 'ex3', type: 'rewrite', prompt: 'Ex 3', difficulty: 3 },
        { id: 'ex4', type: 'translate', prompt: 'Ex 4', difficulty: 4 },
      ] }),
    ]
    const result = standards.validateLessons(lessons)
    expect(result.valid).toBe(false)
    expect(result.stats.passed).toBe(1)
    expect(result.stats.failed).toBe(2)
    expect(result.stats.totalErrors).toBeGreaterThan(0)
  })

  it('handles empty lessons array', () => {
    const standards = new LessonStandards()
    const result = standards.validateLessons([])
    expect(result.valid).toBe(true)
    expect(result.stats.totalLessons).toBe(0)
    expect(result.stats.passed).toBe(0)
    expect(result.stats.failed).toBe(0)
    expect(result.errors).toEqual([])
    expect(result.warnings).toEqual([])
  })

  it('correctly separates errors and warnings in stats', () => {
    const standards = new LessonStandards()
    const lessons = [
      makeLesson({ id: 'a', concepts: [], productionTask: undefined }),
    ]
    const result = standards.validateLessons(lessons)
    expect(result.stats.totalErrors).toBe(1)
    expect(result.stats.totalWarnings).toBe(1)
    expect(result.errors).toHaveLength(1)
    expect(result.warnings).toHaveLength(1)
  })
})

describe('LessonStandards — custom rules', () => {
  it('addRule adds a rule that is evaluated', () => {
    const standards = new LessonStandards()
    standards.addRule({
      id: 'test-max-10',
      field: 'exercises',
      operator: 'max',
      value: 10,
      severity: 'error',
      message: 'Test max rule',
    })
    expect(standards.getRules()).toHaveLength(8)
  })

  it('removeRule removes a rule by ID', () => {
    const standards = new LessonStandards()
    const removed = standards.removeRule('min-5-exercises')
    expect(removed).toBe(true)
    expect(standards.getRule('min-5-exercises')).toBeUndefined()
    expect(standards.getRules()).toHaveLength(6)
  })

  it('removeRule returns false for non-existent rule', () => {
    const standards = new LessonStandards()
    const removed = standards.removeRule('nonexistent')
    expect(removed).toBe(false)
  })

  it('custom rule is evaluated via validateLesson', () => {
    const standards = new LessonStandards()
    standards.addRule({
      id: 'test-min-examples',
      field: 'examples',
      operator: 'min',
      value: 5,
      severity: 'error',
      message: 'Need at least 5 examples',
    })
    const lesson = makeLesson()
    const violations = standards.validateLesson(lesson)
    const customViolations = violations.filter(v => v.ruleId === 'test-min-examples')
    expect(customViolations).toHaveLength(1)
  })

  it('constructor accepts custom rules instead of defaults', () => {
    const customRules: StandardRule[] = [
      {
        id: 'custom-1',
        field: 'exercises',
        operator: 'min',
        value: 1,
        severity: 'error',
        message: 'Need at least 1 exercise',
      },
    ]
    const standards = new LessonStandards(customRules)
    expect(standards.getRules()).toHaveLength(1)
    expect(standards.getRule('custom-1')).toBeDefined()
  })
})

describe('LessonStandards — module singleton', () => {
  beforeEach(() => {
    resetLessonStandards()
  })

  it('initLessonStandards creates a new instance', () => {
    const instance = initLessonStandards()
    expect(instance).toBeInstanceOf(LessonStandards)
  })

  it('getLessonStandards returns the same instance after init', () => {
    const instance1 = initLessonStandards()
    const instance2 = getLessonStandards()
    expect(instance1).toBe(instance2)
  })

  it('getLessonStandards throws before init', () => {
    expect(() => getLessonStandards()).toThrow('not initialized')
  })

  it('hasLessonStandards returns true after init', () => {
    expect(hasLessonStandards()).toBe(false)
    initLessonStandards()
    expect(hasLessonStandards()).toBe(true)
  })

  it('resetLessonStandards clears the singleton', () => {
    initLessonStandards()
    expect(hasLessonStandards()).toBe(true)
    resetLessonStandards()
    expect(hasLessonStandards()).toBe(false)
  })
})

describe('LessonStandards — edge cases', () => {
  it('getRule returns undefined for non-existent rule', () => {
    const standards = new LessonStandards()
    expect(standards.getRule('nonexistent')).toBeUndefined()
  })

  it('empty exercises produces multiple violations', () => {
    const standards = new LessonStandards()
    const lesson = makeLesson({ exercises: [] })
    const violations = standards.validateLesson(lesson)
    expect(violations.some(v => v.ruleId === 'min-5-exercises')).toBe(true)
    expect(violations.some(v => v.ruleId === 'required-difficulty-spread')).toBe(true)
  })
})
