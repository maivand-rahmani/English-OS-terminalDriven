import type { Lesson, Exercise } from './schemas.js'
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

export interface ExerciseWithLesson extends Exercise {
  lessonId: string
  lessonTitle: string
}

export function findExercisesByTrack(lessons: Lesson[], track: SkillTrack): ExerciseWithLesson[] {
  const result: ExerciseWithLesson[] = []
  for (const lesson of lessons) {
    if (lesson.track === track) {
      for (const exercise of lesson.exercises) {
        result.push({ ...exercise, lessonId: lesson.id, lessonTitle: lesson.title })
      }
    }
  }
  return result
}

export function getAvailableTracks(lessons: Lesson[]): SkillTrack[] {
  const tracks = new Set<SkillTrack>()
  for (const lesson of lessons) {
    tracks.add(lesson.track)
  }
  return Array.from(tracks)
}

export function suggestSimilarLessons(lessons: Lesson[], input: string): Lesson[] {
  const normalized = input.toLowerCase()
  const scored = lessons.map((lesson) => {
    let score = 0
    if (lesson.id.toLowerCase() === normalized) score += 100
    if (lesson.title.toLowerCase().includes(normalized)) score += 50
    if (lesson.tags.some((t) => t.toLowerCase().includes(normalized))) score += 25
    if (lesson.level.toLowerCase() === normalized) score += 10
    if (lesson.track.toLowerCase() === normalized) score += 10
    return { lesson, score }
  })
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.lesson)
    .slice(0, 5)
}
