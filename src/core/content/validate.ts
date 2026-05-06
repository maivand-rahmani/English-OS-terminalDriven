import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ContentPackManifestSchema, LessonSchema } from './schemas.js'
import type { ContentPackManifest, Lesson } from './schemas.js'
import { SkillTrackSchema } from '../schemas/common.js'

export interface ValidationError {
  file: string
  message: string
}

export interface ValidationResult {
  valid: boolean
  stats?: {
    lessonCount: number
    levels: string[]
    tracks: string[]
  }
  errors: ValidationError[]
  warnings: ValidationError[]
}

export function validatePack(packPath: string): ValidationResult {
  const errors: ValidationError[] = []
  const warnings: ValidationError[] = []

  const manifestPath = join(packPath, 'manifest.json')
  if (!existsSync(manifestPath)) {
    errors.push({ file: 'manifest.json', message: 'manifest.json not found' })
    return { valid: false, errors, warnings }
  }

  let manifest: Record<string, unknown>
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as Record<string, unknown>
  } catch {
    errors.push({ file: 'manifest.json', message: 'manifest.json is not valid JSON' })
    return { valid: false, errors, warnings }
  }

  const manifestResult = ContentPackManifestSchema.safeParse(manifest)
  let validatedManifest: ContentPackManifest | null = null
  if (manifestResult.success) {
    validatedManifest = manifestResult.data
  } else {
    for (const issue of manifestResult.error.issues) {
      errors.push({
        file: 'manifest.json',
        message: `Field ${issue.path.join('.')}: ${issue.message}`,
      })
    }
  }

  const lessonsDir = join(packPath, 'lessons')
  if (!existsSync(lessonsDir) || !statSync(lessonsDir).isDirectory()) {
    warnings.push({ file: 'lessons', message: 'lessons/ directory not found, skipping lesson validation' })
    return {
      valid: errors.length === 0,
      stats: validatedManifest
        ? { lessonCount: 0, levels: [...validatedManifest.levels], tracks: [...validatedManifest.tracks] }
        : undefined,
      errors,
      warnings,
    }
  }

  const lessonFiles = new Map<string, string>()
  const lessons: Lesson[] = []
  let actualLessonCount = 0

  const trackDirs = readdirSync(lessonsDir).filter((entry) => {
    const entryPath = join(lessonsDir, entry)
    return statSync(entryPath).isDirectory()
  })

  for (const trackDir of trackDirs) {
    const trackResult = SkillTrackSchema.safeParse(trackDir)
    if (!trackResult.success) {
      warnings.push({
        file: `lessons/${trackDir}`,
        message: `"${trackDir}" is not a valid skill track (expected grammar, vocabulary, listening, speaking, writing)`,
      })
      continue
    }

    const trackLessonsDir = join(lessonsDir, trackDir)
    const lessonFileEntries = readdirSync(trackLessonsDir).filter((entry) => {
      const entryPath = join(trackLessonsDir, entry)
      return entry.endsWith('.json') && statSync(entryPath).isFile()
    })

    for (const lessonFile of lessonFileEntries) {
      const lessonPath = join(trackLessonsDir, lessonFile)
      const relPath = relative(packPath, lessonPath)

      let lessonData: Record<string, unknown>
      try {
        lessonData = JSON.parse(readFileSync(lessonPath, 'utf-8')) as Record<string, unknown>
      } catch {
        errors.push({ file: relPath, message: 'File is not valid JSON' })
        continue
      }

      const lessonResult = LessonSchema.safeParse(lessonData)
      if (!lessonResult.success) {
        for (const issue of lessonResult.error.issues) {
          errors.push({
            file: relPath,
            message: `Field ${issue.path.join('.')}: ${issue.message}`,
          })
        }
        continue
      }

      const validatedLesson = lessonResult.data
      actualLessonCount++

      if (lessonFiles.has(validatedLesson.id)) {
        errors.push({
          file: relPath,
          message: `Duplicate lesson id "${validatedLesson.id}" (first seen in ${lessonFiles.get(validatedLesson.id)})`,
        })
        continue
      }

      lessonFiles.set(validatedLesson.id, relPath)
      lessons.push(validatedLesson)
    }
  }

  if (validatedManifest) {
    if (validatedManifest.lessonCount !== actualLessonCount) {
      warnings.push({
        file: 'manifest.json',
        message: `manifest lessonCount (${validatedManifest.lessonCount}) does not match actual lesson count (${actualLessonCount})`,
      })
    }

    for (const lesson of lessons) {
      const file = lessonFiles.get(lesson.id)
      if (!file) continue

      if (!validatedManifest.levels.includes(lesson.level)) {
        warnings.push({
          file,
          message: `Lesson level "${lesson.level}" is not declared in manifest levels`,
        })
      }
      if (!validatedManifest.tracks.includes(lesson.track)) {
        warnings.push({
          file,
          message: `Lesson track "${lesson.track}" is not declared in manifest tracks`,
        })
      }
    }
  }

  for (const lesson of lessons) {
    for (const prereq of lesson.prerequisites) {
      if (!lessonFiles.has(prereq)) {
        const file = lessonFiles.get(lesson.id)
        warnings.push({
          file: file ?? 'unknown',
          message: `Prerequisite lesson "${prereq}" not found in pack`,
        })
      }
    }
  }

  return {
    valid: errors.length === 0,
    stats: validatedManifest
      ? { lessonCount: actualLessonCount, levels: [...validatedManifest.levels], tracks: [...validatedManifest.tracks] }
      : undefined,
    errors,
    warnings,
  }
}
