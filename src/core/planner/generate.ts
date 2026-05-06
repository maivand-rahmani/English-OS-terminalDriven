import { join } from 'node:path'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import type { Profile } from '../schemas/profile.js'
import type { Progress, StudySession, Mistake } from '../schemas/progress.js'
import type { Lesson } from '../content/schemas.js'
import type { CefrLevel } from '../schemas/common.js'
import type { DailyPlan, PlanTask } from './schema.js'
import { getDueMistakes } from '../progress/mistakes.js'
import { findWeakestSkill } from '../progress/weakSpots.js'
import { overallLevel } from '../progress/levels.js'
import { filterByTrack } from '../content/selectors.js'

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface PlanInput {
  profile: Profile
  progress: Progress
  sessions: StudySession[]
  mistakes: Mistake[]
  lessons: Lesson[]
}

const LEVEL_ORDER: CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2']

// ---------------------------------------------------------------------------
// Plan generation
// ---------------------------------------------------------------------------

/**
 * Generate a daily learning plan from learner data.
 * Guarantees: always includes output, prefers weak skills, includes review if due.
 */
export function generatePlan(input: PlanInput): DailyPlan {
  const { profile, progress, mistakes, lessons } = input
  const tasks: PlanTask[] = []
  let totalMinutes = 0
  const today = new Date()
  const todayStr = today.toISOString().slice(0, 10)

  // 1. Review — include when there are unresolved mistakes from the last 14 days
  const dueMistakes = getDueMistakes(mistakes, 14)
  if (dueMistakes.length > 0) {
    const reviewMinutes = Math.min(dueMistakes.length * 3, 15)
    tasks.push({
      id: `review-${todayStr}`,
      type: 'review',
      description: `Review ${dueMistakes.length} due mistake${dueMistakes.length > 1 ? 's' : ''}`,
      estimatedMinutes: reviewMinutes,
      priority: 'high',
    })
    totalMinutes += reviewMinutes
  }

  // 2. Lesson — prefer weakest skill track, then at/below level, then any
  const weakest = findWeakestSkill(progress.skillScores)
  const trackLessons = filterByTrack(lessons, weakest.skill)
  const uncompleted = trackLessons.filter(
    (l) => !progress.completedTopics.includes(l.id),
  )
  const profileLevel = overallLevel(progress.skillScores)

  let chosenLesson: Lesson | undefined

  // Prefer lessons at or below profile level, sorted by estimatedMinutes (shortest first)
  const available = uncompleted
    .filter(
      (l) => LEVEL_ORDER.indexOf(l.level) <= LEVEL_ORDER.indexOf(profileLevel),
    )
    .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)

  if (available.length > 0) {
    chosenLesson = available[0]
  } else if (uncompleted.length > 0) {
    // Fallback: any uncompleted lesson in the weakest track (even above level)
    chosenLesson = uncompleted.sort(
      (a, b) => a.estimatedMinutes - b.estimatedMinutes,
    )[0]
  }

  if (chosenLesson) {
    tasks.push({
      id: `lesson-${chosenLesson.id}`,
      type: 'lesson',
      description: `${chosenLesson.title} (${chosenLesson.track})`,
      track: chosenLesson.track,
      lessonId: chosenLesson.id,
      estimatedMinutes: chosenLesson.estimatedMinutes,
      priority: 'medium',
    })
    totalMinutes += chosenLesson.estimatedMinutes
  } else {
    // No lesson in weakest track — pick any uncompleted lesson from all tracks
    const anyUncompleted = lessons.filter(
      (l) => !progress.completedTopics.includes(l.id),
    )
    if (anyUncompleted.length > 0) {
      const fallback = anyUncompleted.sort(
        (a, b) => a.estimatedMinutes - b.estimatedMinutes,
      )[0]
      tasks.push({
        id: `lesson-${fallback.id}`,
        type: 'lesson',
        description: `${fallback.title} (${fallback.track})`,
        track: fallback.track,
        lessonId: fallback.id,
        estimatedMinutes: fallback.estimatedMinutes,
        priority: 'medium',
      })
      totalMinutes += fallback.estimatedMinutes
    }
  }

  // 3. Output — always include speaking or writing (alternates by day parity)
  const outputDay = today.getDay() // 0 = Sunday, 6 = Saturday
  const outputType = outputDay % 2 === 0 ? 'speaking' : 'writing'
  tasks.push({
    id: `output-${todayStr}`,
    type: 'output',
    description: `${outputType.charAt(0).toUpperCase() + outputType.slice(1)} output: produce at least 2 minutes of spoken English or a short written answer`,
    estimatedMinutes: 15,
    priority: 'high',
  })
  totalMinutes += 15

  // 4. Cap total at profile daily goal (floor at 1 so schema validation passes)
  const cappedMinutes = Math.max(
    1,
    Math.min(totalMinutes, profile.dailyGoalMinutes),
  )

  return {
    date: todayStr,
    generated: today.toISOString(),
    tasks,
    estimatedMinutes: cappedMinutes,
  }
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

/**
 * Save a plan to the data directory (atomic write via .tmp + rename).
 * Does NOT use Zod validation — plan.json is transient and schema-versioned
 * only at the point of creation.
 */
export async function savePlan(dataDir: string, plan: DailyPlan): Promise<void> {
  const planPath = join(dataDir, 'plan.json')
  const tmpPath = planPath + '.tmp'
  await writeFile(tmpPath, JSON.stringify(plan, null, 2), 'utf-8')
  await rename(tmpPath, planPath)
}

/**
 * Load today's plan from the data directory.
 * Returns `null` when:
 *  - the file does not exist
 *  - the plan date does not match today
 *  - the file is corrupted (JSON parse failure)
 */
export async function loadPlan(dataDir: string): Promise<DailyPlan | null> {
  const planPath = join(dataDir, 'plan.json')
  if (!existsSync(planPath)) return null

  try {
    const raw = await readFile(planPath, 'utf-8')
    const parsed = JSON.parse(raw) as DailyPlan
    const today = new Date().toISOString().slice(0, 10)
    if (parsed.date === today && Array.isArray(parsed.tasks)) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}
