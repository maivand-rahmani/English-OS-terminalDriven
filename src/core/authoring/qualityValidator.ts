import { LessonSchema } from '../content/schemas.js'
import type { Lesson } from '../content/schemas.js'

/**
 * Describes a single quality issue found during validation.
 */
export interface ContentQualityIssue {
  /** Dot-path to the offending field (e.g. `explanation.english`, `exercises[2].difficulty`) */
  field: string
  /** Human-readable description of the issue */
  message: string
  /** Severity level — errors penalise the score and cause `passed` to be `false` */
  severity: 'error' | 'warning' | 'info'
  /** Category grouping (e.g. `content`, `exercises`, `concepts`, `difficulty`) */
  category: string
}

/**
 * The result of a content quality validation.
 */
export interface ContentQualityReport {
  /**
   * Numeric quality score from 0–100.
   * Starts at 100 and deducts per issue (error: –15, warning: –5, info: –2).
   */
  score: number
  /** All issues found during validation */
  issues: ContentQualityIssue[]
  /** `true` when there are no error-severity issues */
  passed: boolean
}

/**
 * Validates the pedagogical quality of a lesson object.
 *
 * The input is first parsed with `LessonSchema` to ensure structural validity.
 * When parsing fails the report contains schema errors and a score of 0.
 *
 * ## Quality checks performed
 *  1. **Missing explanation** — `explanation.english` must be non-empty (error)
 *  2. **Insufficient examples** — must have at least 3 examples (warning)
 *  3. **Low exercise count** — must have at least 1 exercise (warning)
 *  4. **Invalid concepts** — every id in `concepts` should exist in `validConceptIds` (warning, only when set supplied)
 *  5. **Duplicate content** — duplicate exercise prompts within the same lesson (error)
 *  6. **Difficulty imbalance** — exercise difficulties should stay within ±3 of the lesson mean (info, requires ≥2 exercises with difficulty)
 *
 * @param lesson - Raw lesson data (will be validated against `LessonSchema`)
 * @param validConceptIds - Optional set of known concept IDs. When provided, any concept id
 *   in `lesson.concepts` that is absent from this set will be flagged as a warning.
 * @returns A structured quality report with score, issues, and pass/fail status.
 */
export function validateContentQuality(
  lesson: unknown,
  validConceptIds?: ReadonlySet<string>,
): ContentQualityReport {
  const issues: ContentQualityIssue[] = []

  // ── Step 1: Schema parse ────────────────────────────────────────────────────

  const parseResult = LessonSchema.safeParse(lesson)
  if (!parseResult.success) {
    for (const issue of parseResult.error.issues) {
      issues.push({
        field: issue.path.join('.'),
        message: issue.message,
        severity: 'error',
        category: 'schema',
      })
    }
    return computeReport(issues)
  }

  const data: Lesson = parseResult.data

  // ── Step 2: Quality checks ──────────────────────────────────────────────────

  // 2a. Missing explanation
  const explanationText = data.explanation.english
  if (!explanationText || explanationText.trim().length === 0) {
    issues.push({
      field: 'explanation.english',
      message: 'Lesson explanation is missing or empty',
      severity: 'error',
      category: 'content',
    })
  }

  // 2b. Insufficient examples
  if (data.examples.length < 3) {
    issues.push({
      field: 'examples',
      message: `Lesson has ${data.examples.length} example(s); expected at least 3`,
      severity: 'warning',
      category: 'content',
    })
  }

  // 2c. Low exercise count
  if (data.exercises.length < 1) {
    issues.push({
      field: 'exercises',
      message: 'Lesson has no exercises; expected at least 1',
      severity: 'warning',
      category: 'exercises',
    })
  }

  // 2d. Invalid concepts (only when a concept registry is provided)
  if (validConceptIds !== undefined && data.concepts.length > 0) {
    for (const conceptId of data.concepts) {
      if (!validConceptIds.has(conceptId)) {
        issues.push({
          field: 'concepts',
          message: `Concept "${conceptId}" is not found in the taxonomy registry`,
          severity: 'warning',
          category: 'concepts',
        })
      }
    }
  }

  // 2e. Duplicate exercise prompts
  const promptGroups = new Map<string, number[]>()
  for (const [index, exercise] of data.exercises.entries()) {
    const normalized = exercise.prompt.trim().toLowerCase()
    const group = promptGroups.get(normalized) ?? []
    group.push(index)
    promptGroups.set(normalized, group)
  }
  for (const [, indices] of promptGroups) {
    if (indices.length > 1) {
      issues.push({
        field: 'exercises',
        message: `Duplicate exercise prompt found at indices: ${indices.join(', ')}`,
        severity: 'error',
        category: 'exercises',
      })
    }
  }

  // 2f. Difficulty imbalance (require ≥2 exercises with difficulty set)
  const difficultyEntries = data.exercises
    .map((exercise, index) => ({ index, difficulty: exercise.difficulty }))
    .filter(
      (entry): entry is { index: number; difficulty: number } =>
        entry.difficulty !== undefined,
    )

  if (difficultyEntries.length >= 2) {
    const mean =
      difficultyEntries.reduce((sum, entry) => sum + entry.difficulty, 0) /
      difficultyEntries.length

    for (const { index, difficulty } of difficultyEntries) {
      if (Math.abs(difficulty - mean) > 3) {
        issues.push({
          field: `exercises[${index}].difficulty`,
          message: `Exercise difficulty (${difficulty}) deviates more than ±3 from lesson mean (${mean.toFixed(1)})`,
          severity: 'info',
          category: 'difficulty',
        })
      }
    }
  }

  return computeReport(issues)
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function computeReport(issues: ContentQualityIssue[]): ContentQualityReport {
  let score = 100
  for (const issue of issues) {
    switch (issue.severity) {
      case 'error':
        score -= 15
        break
      case 'warning':
        score -= 5
        break
      case 'info':
        score -= 2
        break
    }
  }

  return {
    score: Math.max(0, score),
    issues,
    passed: issues.every((issue) => issue.severity !== 'error'),
  }
}
