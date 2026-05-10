import { join } from 'node:path'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import type { Profile } from '../schemas/profile.js'
import type { Progress, StudySession, Mistake } from '../schemas/progress.js'
import type { Lesson } from '../content/schemas.js'
import type { SkillTrack } from '../schemas/common.js'
import type { DailyPlan, PlanTask } from './schema.js'
import { getDueMistakes } from '../progress/mistakes.js'
export { generateAdaptivePlan } from './adaptivePlanner.js'
import { overallLevel } from '../progress/levels.js'
import {
  selectWeakSkillLesson,
  selectPracticeLessons,
  findWeakestSkill,
} from '../content/selectors.js'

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

const PRACTICE_TRACKS: SkillTrack[] = ['grammar', 'vocabulary']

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
  const profileLevel = overallLevel(progress.skillScores)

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

  // 2. Main lesson — weakest skill track
  const { lesson: mainLesson, track: mainTrack } = selectWeakSkillLesson(
    lessons,
    progress.skillScores,
    progress.completedTopics,
    profileLevel,
  )

  if (mainLesson) {
    tasks.push({
      id: `lesson-${mainLesson.id}`,
      type: 'lesson',
      description: `${mainLesson.title} (${mainLesson.track})`,
      track: mainLesson.track,
      lessonId: mainLesson.id,
      estimatedMinutes: mainLesson.estimatedMinutes,
      priority: 'medium',
    })
    totalMinutes += mainLesson.estimatedMinutes
  }

  // 3. Grammar and vocabulary practice — only if not already covered by the main lesson
  const lessonTracks = new Set<SkillTrack>()
  if (mainLesson) lessonTracks.add(mainLesson.track)

  for (const track of PRACTICE_TRACKS) {
    if (lessonTracks.has(track)) continue

    const practiceLessons = selectPracticeLessons(
      lessons,
      track,
      progress.completedTopics,
      1,
    )

    if (practiceLessons.length > 0) {
      const practice = practiceLessons[0]
      const practiceMinutes = Math.min(practice.estimatedMinutes, 10)
      tasks.push({
        id: `practice-${track}-${todayStr}`,
        type: 'practice',
        description: `${track.charAt(0).toUpperCase() + track.slice(1)}: ${practice.title}`,
        track: track as SkillTrack,
        lessonId: practice.id,
        estimatedMinutes: practiceMinutes,
        priority: 'medium',
      })
      totalMinutes += practiceMinutes
    } else {
      // No available lesson — add a lightweight recall prompt
      tasks.push({
        id: `practice-${track}-${todayStr}`,
        type: 'practice',
        track: track as SkillTrack,
        description: `${track.charAt(0).toUpperCase() + track.slice(1)} recall: review recent ${track} notes`,
        estimatedMinutes: 5,
        priority: 'low',
      })
      totalMinutes += 5
    }
  }

  // 4. Output — always include speaking or writing (alternates by day parity)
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

  // 5. Cap total at profile daily goal (floor at 1 so schema validation passes)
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
