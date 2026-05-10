import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { LessonSchema, ExerciseSchema, ResourceSchema, ContentPackManifestSchema } from '../content/schemas.js'
import type { Lesson, Exercise, Resource, ContentPackManifest } from '../content/schemas.js'
import { z } from 'zod'

// ── Types ──

export interface EditOperation {
  field: string
  oldValue: unknown
  newValue: unknown
}

export interface SchemaEditResult {
  success: boolean
  lesson: Lesson
  changes: EditOperation[]
  errors: string[]
}

export interface ValidationResult {
  path: string
  valid: boolean
  errors: { field: string; message: string }[]
  warnings: { field: string; message: string }[]
}

// ── Lesson Editing ──

/**
 * Validate a lesson JSON file against LessonSchema.
 * Returns a ValidationResult with errors and warnings.
 */
export function validateLessonFile(filePath: string): ValidationResult {
  const errors: { field: string; message: string }[] = []
  const warnings: { field: string; message: string }[] = []

  if (!existsSync(filePath)) {
    errors.push({ field: 'file', message: `File not found: ${filePath}` })
    return { path: filePath, valid: false, errors, warnings }
  }

  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf-8')) as Record<string, unknown>
  } catch (e) {
    errors.push({ field: 'file', message: `Invalid JSON: ${e instanceof Error ? e.message : String(e)}` })
    return { path: filePath, valid: false, errors, warnings }
  }

  const result = LessonSchema.safeParse(raw)
  if (result.success) {
    // Check for common issues
    const lesson = result.data
    if (!lesson.explanation?.english || lesson.explanation.english.trim().length === 0) {
      warnings.push({ field: 'explanation', message: 'Explanation is empty' })
    }
    if (!lesson.examples || lesson.examples.length === 0) {
      warnings.push({ field: 'examples', message: 'No examples defined' })
    }
    if (!lesson.exercises || lesson.exercises.length === 0) {
      warnings.push({ field: 'exercises', message: 'No exercises defined' })
    }
    if (!lesson.checklist || lesson.checklist.length === 0) {
      warnings.push({ field: 'checklist', message: 'No checklist items defined' })
    }
    if (!lesson.estimatedMinutes) {
      warnings.push({ field: 'estimatedMinutes', message: 'Estimated minutes not set' })
    }
    return { path: filePath, valid: true, errors, warnings }
  }

  for (const issue of result.error.issues) {
    errors.push({
      field: issue.path.join('.'),
      message: issue.message,
    })
  }

  return { path: filePath, valid: errors.length === 0, errors, warnings }
}

/**
 * Edit a specific field in a lesson file and write the result back.
 * Returns the edit result with before/after diff info.
 */
export function editLessonField(
  filePath: string,
  fieldPath: string,
  value: unknown,
): SchemaEditResult {
  const errors: string[] = []
  const changes: EditOperation[] = []

  if (!existsSync(filePath)) {
    errors.push(`File not found: ${filePath}`)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf-8')) as Record<string, unknown>
  } catch (e) {
    errors.push(`Invalid JSON: ${e instanceof Error ? e.message : String(e)}`)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  const oldValue = getNestedValue(raw, fieldPath)
  setNestedValue(raw, fieldPath, value)

  changes.push({ field: fieldPath, oldValue, newValue: value })

  // Validate the edited lesson
  const result = LessonSchema.safeParse(raw)
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${issue.path.join('.')}: ${issue.message}`)
    }
    // Revert
    setNestedValue(raw, fieldPath, oldValue)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  // Write back
  try {
    mkdirSync(dirname(filePath), { recursive: true })
    writeFileSync(filePath, JSON.stringify(result.data, null, 2) + '\n', 'utf-8')
  } catch (e) {
    errors.push(`Write failed: ${e instanceof Error ? e.message : String(e)}`)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  return { success: true, lesson: result.data, changes, errors }
}

/**
 * Add an exercise to a lesson file.
 */
export function addExercise(
  filePath: string,
  exercise: Exercise,
): SchemaEditResult {
  const errors: string[] = []
  const changes: EditOperation[] = []

  if (!existsSync(filePath)) {
    errors.push(`File not found: ${filePath}`)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf-8')) as Record<string, unknown>
  } catch (e) {
    errors.push(`Invalid JSON: ${e instanceof Error ? e.message : String(e)}`)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  const exercises = (raw.exercises as Record<string, unknown>[]) ?? []
  exercises.push(exercise as unknown as Record<string, unknown>)
  raw.exercises = exercises

  const result = LessonSchema.safeParse(raw)
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${issue.path.join('.')}: ${issue.message}`)
    }
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  changes.push({ field: 'exercises', oldValue: exercises.length - 1, newValue: exercises.length })

  try {
    writeFileSync(filePath, JSON.stringify(result.data, null, 2) + '\n', 'utf-8')
  } catch (e) {
    errors.push(`Write failed: ${e instanceof Error ? e.message : String(e)}`)
    return { success: false, lesson: {} as Lesson, changes, errors }
  }

  return { success: true, lesson: result.data, changes, errors }
}

// ── Manifest Editing ──

/**
 * Validate a pack manifest file against ContentPackManifestSchema.
 */
export function validateManifestFile(filePath: string): ValidationResult {
  const errors: { field: string; message: string }[] = []
  const warnings: { field: string; message: string }[] = []

  if (!existsSync(filePath)) {
    errors.push({ field: 'file', message: `File not found: ${filePath}` })
    return { path: filePath, valid: false, errors, warnings }
  }

  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf-8')) as Record<string, unknown>
  } catch (e) {
    errors.push({ field: 'file', message: `Invalid JSON: ${e instanceof Error ? e.message : String(e)}` })
    return { path: filePath, valid: false, errors, warnings }
  }

  const result = ContentPackManifestSchema.safeParse(raw)
  if (result.success) {
    return { path: filePath, valid: true, errors, warnings }
  }

  for (const issue of result.error.issues) {
    errors.push({
      field: issue.path.join('.'),
      message: issue.message,
    })
  }

  return { path: filePath, valid: false, errors, warnings }
}

// ── Utilities ──

/**
 * Get a nested value from an object using dot notation.
 * e.g., getNestedValue({a: {b: 1}}, 'a.b') => 1
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.')
  let current: unknown = obj
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined
    }
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

/**
 * Set a nested value in an object using dot notation.
 * Creates intermediate objects as needed.
 */
function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split('.')
  let current = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (!(part in current) || current[part] === null || typeof current[part] !== 'object') {
      current[part] = {}
    }
    current = current[part] as Record<string, unknown>
  }
  current[parts[parts.length - 1]] = value
}
