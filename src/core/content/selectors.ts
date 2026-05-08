import type { Lesson, Exercise } from './schemas.js'
import type { CefrLevel, SkillTrack } from '../schemas/common.js'
import type { Mistake } from '../schemas/progress.js'

const SKILL_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const LEVEL_ORDER: CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2']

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

// ─────────────────────────────────────────────────────────────
// Weak-skill lesson selector
// ─────────────────────────────────────────────────────────────

/**
 * Find the weakest skill from skill scores (lowest score).
 */
export function findWeakestSkill(skillScores: Record<SkillTrack, number>): {
  skill: SkillTrack
  score: number
} {
  let weakest: SkillTrack = SKILL_ORDER[0]
  let minScore = skillScores[SKILL_ORDER[0]] ?? Infinity

  for (const skill of SKILL_ORDER) {
    const score = skillScores[skill] ?? 0
    if (score < minScore) {
      minScore = score
      weakest = skill
    }
  }

  return { skill: weakest, score: minScore }
}

/**
 * Select the best uncompleted lesson for a specific skill track.
 * Prefers lessons at or below the profile level, sorted by shortest first.
 * Falls back to any uncompleted lesson in that track.
 */
export function selectLessonForTrack(
  lessons: Lesson[],
  track: SkillTrack,
  completedTopics: string[],
  profileLevel: CefrLevel,
): Lesson | null {
  const trackLessons = lessons.filter(
    (l) => l.track === track && !completedTopics.includes(l.id),
  )

  if (trackLessons.length === 0) return null

  // Prefer lessons at or below profile level, shortest first
  const atLevel = trackLessons
    .filter((l) => LEVEL_ORDER.indexOf(l.level) <= LEVEL_ORDER.indexOf(profileLevel))
    .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)

  if (atLevel.length > 0) return atLevel[0]

  // Fallback: any uncompleted in this track, shortest first
  return trackLessons.sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)[0]
}

/**
 * Select the best uncompleted lesson for the weakest skill track.
 * This is used to determine the main lesson focus for a daily plan.
 */
export function selectWeakSkillLesson(
  lessons: Lesson[],
  skillScores: Record<SkillTrack, number>,
  completedTopics: string[],
  profileLevel: CefrLevel,
): { lesson: Lesson | null; track: SkillTrack } {
  const weakest = findWeakestSkill(skillScores)
  const lesson = selectLessonForTrack(lessons, weakest.skill, completedTopics, profileLevel)
  return { lesson, track: weakest.skill }
}

/**
 * Select up to `count` uncompleted lessons for practice in the given track.
 * Filters out lessons that are already completed and returns the shortest ones first.
 */
export function selectPracticeLessons(
  lessons: Lesson[],
  track: SkillTrack,
  completedTopics: string[],
  count = 1,
): Lesson[] {
  return lessons
    .filter((l) => l.track === track && !completedTopics.includes(l.id))
    .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)
    .slice(0, count)
}

// ─────────────────────────────────────────────────────────────
// Due topic / review selectors
// ─────────────────────────────────────────────────────────────

/**
 * Identify lessons that have unresolved mistakes associated with them.
 * These are "due topics" — lessons with mistakes that need review.
 * Returns lessons whose IDs match topicId in unresolved mistakes,
 * plus the count of associated unresolved mistakes.
 */
export function getDueTopics(
  lessons: Lesson[],
  mistakes: Mistake[],
): Array<{ lesson: Lesson; mistakeCount: number }> {
  const unresolved = mistakes.filter((m) => !m.resolved && m.topicId)
  const topicCount = new Map<string, number>()

  for (const m of unresolved) {
    if (m.topicId) {
      topicCount.set(m.topicId, (topicCount.get(m.topicId) ?? 0) + 1)
    }
  }

  return lessons
    .filter((l) => topicCount.has(l.id))
    .map((l) => ({ lesson: l, mistakeCount: topicCount.get(l.id) ?? 0 }))
    .sort((a, b) => b.mistakeCount - a.mistakeCount)
}
