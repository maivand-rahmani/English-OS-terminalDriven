import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ContentPackManifestSchema, LessonSchema, ResourceSchema, ResourceTypeSchema } from './schemas.js'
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

      if (!lesson.primaryCompetencyId) {
        warnings.push({
          file,
          message: 'Lesson is missing primaryCompetencyId for adaptive curriculum linking',
        })
      }
      if (!lesson.cognitiveOperation) {
        warnings.push({
          file,
          message: 'Lesson is missing cognitiveOperation for adaptive curriculum linking',
        })
      }
      if (!lesson.contextDomain) {
        warnings.push({
          file,
          message: 'Lesson is missing contextDomain for adaptive curriculum linking',
        })
      }
      if (lesson.track === 'listening' && !lesson.inputComplexity) {
        warnings.push({
          file,
          message: 'Listening lesson is missing inputComplexity metadata',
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

  const resourcesDir = join(packPath, 'resources')
  if (existsSync(resourcesDir) && statSync(resourcesDir).isDirectory()) {
    let actualResourceCount = 0
    const resourceTypeDirs = readdirSync(resourcesDir).filter((entry) => {
      const entryPath = join(resourcesDir, entry)
      return statSync(entryPath).isDirectory()
    })

    for (const typeDir of resourceTypeDirs) {
      const typeResult = ResourceTypeSchema.safeParse(typeDir)
      if (!typeResult.success) {
        warnings.push({
          file: `resources/${typeDir}`,
          message: `"${typeDir}" is not a valid resource type (expected youtube, article, podcast, audio, transcript, dialogue, pronunciation-sample)`,
        })
        continue
      }

      const typeDirPath = join(resourcesDir, typeDir)
      const resourceFiles = readdirSync(typeDirPath).filter((entry) => {
        const entryPath = join(typeDirPath, entry)
        return entry.endsWith('.json') && statSync(entryPath).isFile()
      })

      for (const resourceFile of resourceFiles) {
        const resourcePath = join(typeDirPath, resourceFile)
        const relPath = relative(packPath, resourcePath)

        let resourceData: Record<string, unknown>
        try {
          resourceData = JSON.parse(readFileSync(resourcePath, 'utf-8')) as Record<string, unknown>
        } catch {
          errors.push({ file: relPath, message: 'File is not valid JSON' })
          continue
        }

        const resourceResult = ResourceSchema.safeParse(resourceData)
        if (!resourceResult.success) {
          for (const issue of resourceResult.error.issues) {
            errors.push({
              file: relPath,
              message: `Field ${issue.path.join('.')}: ${issue.message}`,
            })
          }
          continue
        }

        actualResourceCount++
      }
    }

    if (validatedManifest && validatedManifest.resourceCount !== undefined) {
      if (validatedManifest.resourceCount !== actualResourceCount) {
        warnings.push({
          file: 'manifest.json',
          message: `manifest resourceCount (${validatedManifest.resourceCount}) does not match actual resource count (${actualResourceCount})`,
        })
      }
    }
  } else {
    if (validatedManifest && validatedManifest.resourceCount && validatedManifest.resourceCount > 0) {
      warnings.push({
        file: 'resources',
        message: 'resources/ directory not found but manifest declares resourceCount > 0',
      })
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
