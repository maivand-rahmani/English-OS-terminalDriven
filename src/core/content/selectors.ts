import type { Lesson } from './schemas.js'
import type { CefrLevel, SkillTrack } from '../schemas/common.js'

export function filterByLevel(lessons: Lesson[], level: CefrLevel): Lesson[] {
  return lessons.filter(lesson => lesson.level === level)
}

export function filterByTrack(lessons: Lesson[], track: SkillTrack): Lesson[] {
  return lessons.filter(lesson => lesson.track === track)
}

export function filterByLevelAndTrack(
  lessons: Lesson[],
  level: CefrLevel,
  track: SkillTrack
): Lesson[] {
  return lessons.filter(lesson => lesson.level === level && lesson.track === track)
}

export function findByAlias(lessons: Lesson[], alias: string): Lesson | null {
  const normalizedAlias = alias.toLowerCase()

  for (const lesson of lessons) {
    if (lesson.id === alias) {
      return lesson
    }
  }

  for (const lesson of lessons) {
    if (lesson.title.toLowerCase() === normalizedAlias) {
      return lesson
    }
  }

  for (const lesson of lessons) {
    if (lesson.tags.some(tag => tag.toLowerCase() === normalizedAlias)) {
      return lesson
    }
  }

  return null
}

export function findPrerequisites(lessons: Lesson[], lessonId: string): Lesson[] {
  const lesson = lessons.find(l => l.id === lessonId)
  if (!lesson) {
    return []
  }
  return lessons.filter(l => lesson.prerequisites.includes(l.id))
}
