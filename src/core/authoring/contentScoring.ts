import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { LessonSchema } from '../content/schemas.js'
import type { Lesson } from '../content/schemas.js'

// ── Scoring constants ──

/** Maximum raw score for the explanation dimension. */
const MAX_EXPLANATION = 30
/** Maximum raw score for the exercise dimension. */
const MAX_EXERCISE = 30
/** Maximum raw score for the production dimension. */
const MAX_PRODUCTION = 20
/** Maximum raw score for the structure dimension. */
const MAX_STRUCTURE = 20

/** Maximum possible weighted total across all dimensions. */
const MAX_TOTAL =
  MAX_EXPLANATION * 0.30 +
  MAX_EXERCISE * 0.30 +
  MAX_PRODUCTION * 0.20 +
  MAX_STRUCTURE * 0.20

// ── Types ──

export interface LessonScore {
  /** Lesson identifier. */
  lessonId: string
  /** Quality score for the explanation content (0–30). */
  explanationScore: number
  /** Quality score for the exercises (0–30). */
  exerciseScore: number
  /** Quality score for the production task (0–20). */
  productionScore: number
  /** Quality score for the lesson structure (0–20). */
  structureScore: number
  /** Weighted total score across all dimensions. */
  total: number
  /** Maximum possible weighted total. */
  maxTotal: number
}

export interface PackScoreReport {
  /** Content-pack identifier from the manifest. */
  packId: string
  /** Per-lesson scores within the pack. */
  lessons: LessonScore[]
  /** Arithmetic mean of lesson totals across the pack. */
  averageTotal: number
}

// ── Dimension scorers ──

function getExplanationScore(lesson: Lesson): number {
  let score = 0
  const len = lesson.explanation.english.length

  // Explanation length (0–15)
  if (len >= 600) score += 15
  else if (len >= 300) score += 12
  else if (len >= 100) score += 8
  else if (len >= 50) score += 4

  // Examples presence (0–5)
  if (lesson.examples.length >= 3) score += 5
  else if (lesson.examples.length >= 1) score += 3

  // Common mistakes (0–10)
  const mistakes = lesson.commonMistakes
  if (mistakes !== undefined && mistakes.length > 0) score += 10
  else if (mistakes !== undefined) score += 4

  return score
}

function getExerciseScore(lesson: Lesson): number {
  let score = 0
  const exercises = lesson.exercises
  const count = exercises.length

  // Exercise count (0–10)
  if (count >= 7) score += 10
  else if (count >= 4) score += 6
  else if (count >= 1) score += 3

  // Exercise type variety (0–10)
  const typeCount = new Set(exercises.map(e => e.type)).size
  if (typeCount >= 5) score += 10
  else if (typeCount === 4) score += 8
  else if (typeCount === 3) score += 6
  else if (typeCount === 2) score += 4
  else if (typeCount === 1) score += 2

  // Answers provided ratio (0–10)
  if (count > 0) {
    const withAnswers = exercises.filter(e => {
      if (e.answer === undefined) return false
      if (Array.isArray(e.answer)) return e.answer.length > 0
      return e.answer.length > 0
    }).length
    score += Math.round((withAnswers / count) * 10)
  }

  return score
}

function getProductionScore(lesson: Lesson): number {
  const task = lesson.productionTask
  if (task === undefined) return 0

  let score = 8 // task exists

  if (task.feedbackRubric.length > 0) score += 6  // has rubric
  if (task.minWords !== undefined) score += 3      // word limit
  if (task.minSeconds !== undefined) score += 3    // time limit

  return score
}

function getStructureScore(lesson: Lesson): number {
  let score = 0
  const checklistCount = lesson.checklist.length
  const resourceCount = lesson.resources.length

  // Checklist (0–8)
  if (checklistCount >= 7) score += 8
  else if (checklistCount >= 4) score += 5
  else if (checklistCount >= 1) score += 3

  // Resources (0–6)
  if (resourceCount >= 3) score += 6
  else if (resourceCount >= 1) score += 3

  // Exercise difficulty markers (0–6)
  if (lesson.exercises.some(e => e.difficulty !== undefined)) score += 6

  return score
}

// ── Public API ──

/**
 * Score a single lesson across four quality dimensions.
 *
 * The lesson object is parsed through `LessonSchema` first. If parsing fails,
 * a zeroed score for that lesson is returned.
 *
 * @param lesson - An unknown value expected to conform to `LessonSchema`.
 * @returns A `LessonScore` with per-dimension scores and a weighted total.
 */
export function scoreLesson(lesson: unknown): LessonScore {
  const zeroed: LessonScore = {
    lessonId: '',
    explanationScore: 0,
    exerciseScore: 0,
    productionScore: 0,
    structureScore: 0,
    total: 0,
    maxTotal: Math.round(MAX_TOTAL * 100) / 100,
  }

  let parsed: Lesson
  try {
    parsed = LessonSchema.parse(lesson)
  } catch {
    return zeroed
  }

  const explanationScore = getExplanationScore(parsed)
  const exerciseScore = getExerciseScore(parsed)
  const productionScore = getProductionScore(parsed)
  const structureScore = getStructureScore(parsed)

  const total =
    explanationScore * 0.30 +
    exerciseScore * 0.30 +
    productionScore * 0.20 +
    structureScore * 0.20

  return {
    lessonId: parsed.id,
    explanationScore,
    exerciseScore,
    productionScore,
    structureScore,
    total: Math.round(total * 100) / 100,
    maxTotal: Math.round(MAX_TOTAL * 100) / 100,
  }
}

/**
 * Score every lesson in a content pack directory.
 *
 * The function reads `manifest.json` for the pack identifier and walks the
 * `lessons/` sub-directory tree (`{track}/{lessonId}.json`) to discover and
 * score each lesson. Invalid or unparseable lesson files are silently skipped.
 *
 * @param packPath - Absolute or relative path to the pack directory (must
 *                   contain `manifest.json` and a `lessons/` sub-directory).
 * @returns A `PackScoreReport` with per-lesson scores and the pack average.
 */
export function scorePack(packPath: string): PackScoreReport {
  // ── Read pack manifest for the identifier ──
  let packId: string
  try {
    const manifestRaw = readFileSync(join(packPath, 'manifest.json'), 'utf-8')
    const manifest = JSON.parse(manifestRaw)
    packId = typeof manifest.id === 'string' ? manifest.id : 'unknown'
  } catch {
    packId = 'unknown'
  }

  const lessons: LessonScore[] = []

  // ── Walk lesson directories ──
  const lessonsDir = join(packPath, 'lessons')
  let trackDirs: string[]
  try {
    trackDirs = readdirSync(lessonsDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
  } catch {
    return { packId, lessons: [], averageTotal: 0 }
  }

  for (const track of trackDirs) {
    const trackDir = join(lessonsDir, track)
    let lessonFiles: string[]
    try {
      lessonFiles = readdirSync(trackDir).filter(f => f.endsWith('.json'))
    } catch {
      continue
    }

    for (const file of lessonFiles) {
      try {
        const raw = readFileSync(join(trackDir, file), 'utf-8')
        const parsed = JSON.parse(raw)
        const score = scoreLesson(parsed)
        lessons.push(score)
      } catch {
        // Skip files that cannot be read or scored
      }
    }
  }

  // ── Compute pack average ──
  const averageTotal =
    lessons.length > 0
      ? Math.round(
          (lessons.reduce((sum, l) => sum + l.total, 0) / lessons.length) *
            100,
        ) / 100
      : 0

  return { packId, lessons, averageTotal }
}
