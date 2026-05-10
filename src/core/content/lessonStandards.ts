import { z } from 'zod'
import type { Lesson } from './schemas.js'
import _defaultRules from './data/lesson-standards.json' with { type: 'json' }

export const StandardRuleSchema = z.object({
  id: z.string(),
  field: z.string(),
  operator: z.enum(['min', 'max', 'required', 'pattern', 'custom']),
  value: z.union([z.number(), z.boolean(), z.string(), z.array(z.any())]),
  severity: z.enum(['error', 'warning']),
  message: z.string(),
})

export type StandardRule = z.infer<typeof StandardRuleSchema>

export const StandardViolationSchema = z.object({
  ruleId: z.string().min(1),
  lessonId: z.string().min(1),
  field: z.string().min(1),
  message: z.string().min(1),
  severity: z.enum(['error', 'warning']),
})

export type StandardViolation = z.infer<typeof StandardViolationSchema>

export const LessonValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(StandardViolationSchema),
  warnings: z.array(StandardViolationSchema),
  stats: z.object({
    totalLessons: z.number(),
    passed: z.number(),
    failed: z.number(),
    totalErrors: z.number(),
    totalWarnings: z.number(),
  }),
})

export type LessonValidationResult = z.infer<typeof LessonValidationResultSchema>

const DEFAULT_RULES: StandardRule[] = _defaultRules as StandardRule[]

export class LessonStandards {
  private _rules: StandardRule[]
  private _rulesById: Map<string, StandardRule>

  constructor(rules?: StandardRule[]) {
    this._rules = rules ?? [...DEFAULT_RULES]
    this._rulesById = new Map()
    for (const rule of this._rules) {
      this._rulesById.set(rule.id, rule)
    }
  }

  static getDefaults(): LessonStandards {
    return new LessonStandards()
  }

  addRule(rule: StandardRule): void {
    this._rules.push(rule)
    this._rulesById.set(rule.id, rule)
  }

  removeRule(ruleId: string): boolean {
    const existed = this._rulesById.has(ruleId)
    if (!existed) return false
    this._rules = this._rules.filter(r => r.id !== ruleId)
    this._rulesById.delete(ruleId)
    return true
  }

  getRules(): StandardRule[] {
    return [...this._rules]
  }

  getRule(ruleId: string): StandardRule | undefined {
    return this._rulesById.get(ruleId)
  }

  validateLesson(lesson: Lesson): StandardViolation[] {
    const violations: StandardViolation[] = []
    for (const rule of this._rules) {
      const violation = this._evaluateRule(rule, lesson)
      if (violation) {
        violations.push(violation)
      }
    }
    return violations
  }

  validateLessons(lessons: Lesson[]): LessonValidationResult {
    const allViolations: StandardViolation[] = []
    let passed = 0

    for (const lesson of lessons) {
      const violations = this.validateLesson(lesson)
      allViolations.push(...violations)
      if (violations.length === 0) {
        passed++
      }
    }

    const errors = allViolations.filter(v => v.severity === 'error')
    const warnings = allViolations.filter(v => v.severity === 'warning')
    const failed = lessons.length - passed

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      stats: {
        totalLessons: lessons.length,
        passed,
        failed,
        totalErrors: errors.length,
        totalWarnings: warnings.length,
      },
    }
  }

  private _evaluateRule(rule: StandardRule, lesson: Lesson): StandardViolation | null {
    const fieldPath = rule.field

    if (rule.operator === 'custom') {
      return this._evaluateCustomRule(rule, lesson)
    }

    const value = this._getFieldValue(lesson, fieldPath)

    if (rule.operator === 'required') {
      if (
        value === undefined ||
        value === null ||
        value === false ||
        value === '' ||
        (Array.isArray(value) && value.length === 0)
      ) {
        return {
          ruleId: rule.id,
          lessonId: lesson.id,
          field: fieldPath,
          message: rule.message,
          severity: rule.severity,
        }
      }
      return null
    }

    if (rule.operator === 'min') {
      const threshold = rule.value as number
      if (value === undefined || value === null) {
        return {
          ruleId: rule.id,
          lessonId: lesson.id,
          field: fieldPath,
          message: rule.message,
          severity: rule.severity,
        }
      }
      let actual: number
      if (Array.isArray(value)) {
        actual = value.length
      } else if (typeof value === 'number') {
        actual = value
      } else {
        return null
      }
      if (actual < threshold) {
        return {
          ruleId: rule.id,
          lessonId: lesson.id,
          field: fieldPath,
          message: rule.message,
          severity: rule.severity,
        }
      }
      return null
    }

    if (rule.operator === 'max') {
      const threshold = rule.value as number
      if (value === undefined || value === null) {
        return null
      }
      let actual: number
      if (Array.isArray(value)) {
        actual = value.length
      } else if (typeof value === 'number') {
        actual = value
      } else {
        return null
      }
      if (actual > threshold) {
        return {
          ruleId: rule.id,
          lessonId: lesson.id,
          field: fieldPath,
          message: rule.message,
          severity: rule.severity,
        }
      }
      return null
    }

    return null
  }

  private _evaluateCustomRule(rule: StandardRule, lesson: Lesson): StandardViolation | null {
    const fieldPath = rule.field

    if (fieldPath === 'exercises[].difficulty') {
      const exercises = lesson.exercises
      if (!exercises || exercises.length === 0) {
        return {
          ruleId: rule.id,
          lessonId: lesson.id,
          field: fieldPath,
          message: rule.message,
          severity: rule.severity,
        }
      }
      const difficulties = new Set<number>()
      for (const ex of exercises) {
        if (ex.difficulty !== undefined && ex.difficulty !== null) {
          difficulties.add(ex.difficulty)
        }
      }
      const threshold = rule.value as number
      if (difficulties.size < threshold) {
        return {
          ruleId: rule.id,
          lessonId: lesson.id,
          field: fieldPath,
          message: rule.message,
          severity: rule.severity,
        }
      }
      return null
    }

    return null
  }

  private _getFieldValue(lesson: Lesson, fieldPath: string): unknown {
    return (lesson as Record<string, unknown>)[fieldPath]
  }
}

let _instance: LessonStandards | null = null

export function initLessonStandards(): LessonStandards {
  if (!_instance) {
    _instance = new LessonStandards()
  }
  return _instance
}

export function getLessonStandards(): LessonStandards {
  if (!_instance) {
    throw new Error('LessonStandards not initialized. Call initLessonStandards() first.')
  }
  return _instance
}

export function hasLessonStandards(): boolean {
  return _instance !== null
}

export function resetLessonStandards(): void {
  _instance = null
}
