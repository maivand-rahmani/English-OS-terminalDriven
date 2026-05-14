import type { Progress, Mistake } from '../schemas/progress.js'
import type { Lesson, Resource } from '../content/schemas.js'
import type { ContentRegistry } from '../content/registry.js'
import type { CompetencyRegistry } from '../content/competencyRegistry.js'
import type { SkillTrack } from '../schemas/common.js'
import type { PlanInput } from './generate.js'
import type { DailyPlan, PlanTask, PlannerConfig } from './schema.js'
import type { MasteryRegistry } from '../content/masteryRegistry.js'
import type { ConceptRegistry } from '../content/conceptRegistry.js'
import type { LessonConceptIndexer } from '../content/conceptIndexer.js'
import type { CurriculumBlueprint } from '../content/curriculumBlueprint.js'

import { getDueMistakes } from '../progress/mistakes.js'
import { overallLevel } from '../progress/levels.js'
import {
  selectWeakSkillLesson,
  selectPracticeLessons,
} from '../content/selectors.js'

// ---------------------------------------------------------------------------
// DifficultyTracker — minimal interface (class not yet in codebase)
// ---------------------------------------------------------------------------

export interface DifficultyTracker {
  recommendedDifficulty(conceptId: string): number
}

const DEFAULT_CONFIG: PlannerConfig = {
  interleavingEnabled: true,
  fatigueTrackLimit: 2,
  fatigueConceptLimit: 2,
  reviewRatioMin: 0.2,
  reviewRatioMax: 0.4,
  challengeZoneOffset: 2,
  minMasteryForLesson: 0.3,
}

const SKILL_TRACKS: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const PRACTICE_TRACKS: SkillTrack[] = ['grammar', 'vocabulary']

// ---------------------------------------------------------------------------
// AdaptivePlanner
// ---------------------------------------------------------------------------

export class AdaptivePlanner {
  private _config: PlannerConfig
  private _conceptReg: ConceptRegistry | undefined
  private _masteryReg: MasteryRegistry | undefined
  private _indexer: LessonConceptIndexer | undefined
  private _blueprint: CurriculumBlueprint | undefined
  private _difficultyTracker: DifficultyTracker | undefined
  private _contentReg: ContentRegistry | undefined
  private _competencyReg: CompetencyRegistry | undefined

  constructor(config?: Partial<PlannerConfig>) {
    this._config = { ...DEFAULT_CONFIG, ...config }
  }

  setConceptRegistry(reg?: ConceptRegistry): void {
    this._conceptReg = reg
  }

  setMasteryRegistry(reg?: MasteryRegistry): void {
    this._masteryReg = reg
  }

  setIndexer(indexer?: LessonConceptIndexer): void {
    this._indexer = indexer
  }

  setBlueprint(blueprint?: CurriculumBlueprint): void {
    this._blueprint = blueprint
  }

  setDifficultyTracker(tracker?: DifficultyTracker): void {
    this._difficultyTracker = tracker
  }

  setContentRegistry(reg?: ContentRegistry): void {
    this._contentReg = reg
  }

  setCompetencyRegistry(reg?: CompetencyRegistry): void {
    this._competencyReg = reg
  }

  // ── 8-step adaptive planning pipeline ──

  generatePlan(input: PlanInput): DailyPlan {
    const tasks: PlanTask[] = []
    const { profile, progress, mistakes, lessons } = input
    const today = new Date()
    const todayStr = today.toISOString().slice(0, 10)
    const profileLevel = overallLevel(progress.skillScores)
    const dailyGoal = profile.dailyGoalMinutes

    const trackTaskCount: Partial<Record<SkillTrack, number>> = {}
    const conceptTaskCount: Record<string, number> = {}

    // 2. Review prioritization — mastery-driven or V1 mistake-based
    this._addReviewTasks(tasks, mistakes, todayStr, dailyGoal)

    // 3. Concept gap analysis + 4. Lesson selection + 5. Difficulty awareness
    if (this._conceptReg) {
      const conceptGaps = this._analyzeConceptGaps(progress)
      this._selectLessonsFromGaps(
        tasks, conceptGaps, lessons, progress.completedTopics,
        trackTaskCount, conceptTaskCount,
      )
      this._applyDifficulty(tasks)
    } else {
      // V1 fallback — no concept registry available
      this._selectLessonsV1(tasks, lessons, progress, profileLevel, todayStr, trackTaskCount)
    }

    // 6. Output task
    this._addOutputTask(tasks, today, todayStr, progress)

    // 6b. Resource watch/read tasks
    this._addResourceTasks(tasks, lessons, todayStr, dailyGoal)

    // 7. Fatigue control enforced during insertion; final hook preserved
    this._enforceFatigueLimits(tasks, trackTaskCount, conceptTaskCount)

    // 8. Cap at daily goal
    const totalMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0)
    const cappedMinutes = Math.max(1, Math.min(totalMinutes, dailyGoal))

    return {
      date: todayStr,
      generated: today.toISOString(),
      tasks,
      estimatedMinutes: cappedMinutes,
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Step 2 — Review prioritization
  // ─────────────────────────────────────────────────────────────

  private _addReviewTasks(
    tasks: PlanTask[],
    mistakes: Mistake[],
    todayStr: string,
    dailyGoal: number,
  ): void {
    if (this._masteryReg) {
      const dueRecords = this._masteryReg.getDueConcepts(45)
      if (dueRecords.length === 0) return

      const reviewBudget = Math.floor(dailyGoal * this._config.reviewRatioMax)
      let reviewMinutes = 0
      const reviewTasks: PlanTask[] = []

      for (const record of dueRecords) {
        const urgency = this._masteryReg.getReviewUrgency(record.conceptId)
        const taskMins = Math.min(Math.ceil(urgency / 10), 10)
        if (reviewMinutes + taskMins > reviewBudget) break

        reviewTasks.push({
          id: `review-mastery-${record.conceptId}-${todayStr}`,
          type: 'review',
          description: `Review concept (mastery: ${(record.mastery * 100).toFixed(0)}%)`,
          estimatedMinutes: taskMins,
          priority: 'high',
          conceptIds: [record.conceptId],
          reason: `review due: urgency ${urgency}`,
        })
        reviewMinutes += taskMins
      }

      if (reviewTasks.length > 0) {
        tasks.push(...reviewTasks)
      }
    } else {
      const dueMistakes = getDueMistakes(mistakes, 14)
      if (dueMistakes.length === 0) return

      const reviewMinutes = Math.min(dueMistakes.length * 3, 15)
      tasks.push({
        id: `review-${todayStr}`,
        type: 'review',
        description: `Review ${dueMistakes.length} due mistake${dueMistakes.length > 1 ? 's' : ''}`,
        estimatedMinutes: reviewMinutes,
        priority: 'high',
      })
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Step 3 — Concept gap analysis
  // ─────────────────────────────────────────────────────────────

  private _analyzeConceptGaps(_progress: Progress): Array<{
    conceptId: string
    track: SkillTrack
    mastery: number
    reason: string
  }> {
    const conceptReg = this._conceptReg!
    const masteryReg = this._masteryReg
    const adaptiveMastery = _progress.adaptiveState.conceptMastery
    const allConcepts = conceptReg.getAll()

    const gaps: Array<{ conceptId: string; track: SkillTrack; mastery: number; reason: string }> = []

    for (const track of SKILL_TRACKS) {
      const trackConcepts = allConcepts.filter(c => this._taxonomyMatchesTrack(c.taxonomy, track))
      if (trackConcepts.length === 0) continue

      const scored = trackConcepts.map(c => ({
        concept: c,
        mastery: adaptiveMastery[c.id]?.mastery ?? masteryReg?.get(c.id)?.mastery ?? 0,
      }))

      const unmastered = masteryReg
        ? scored.filter(s => s.mastery <= 0.8)
        : scored

      const eligible = unmastered
        .filter(s => this._prerequisitesMet(s.concept, masteryReg))
        .sort((a, b) => a.mastery - b.mastery)
        .slice(0, this._config.fatigueConceptLimit)

      for (const item of eligible) {
        gaps.push({
          conceptId: item.concept.id,
          track,
          mastery: item.mastery,
          reason: masteryReg
            ? `low mastery: ${item.mastery.toFixed(2)}`
            : 'no mastery data',
        })
      }
    }

    return gaps
  }

  /**
   * Returns true when all prerequisites exist in the concept registry and,
   * if a mastery registry is available, each has mastery above the configured
   * minimum for lesson selection.
   */
  private _prerequisitesMet(
    concept: { prerequisites: string[] },
    masteryReg?: MasteryRegistry,
  ): boolean {
    if (concept.prerequisites.length === 0) return true

    const conceptReg = this._conceptReg!
    for (const prereqId of concept.prerequisites) {
      if (!conceptReg.has(prereqId)) return false

      if (masteryReg) {
        const record = masteryReg.get(prereqId)
        if (!record || record.mastery <= this._config.minMasteryForLesson) return false
      }
    }

    return true
  }

  /**
   * Matches taxonomy IDs that start with "${track}/" or equal the track name
   * exactly (e.g. "grammar/tenses" for track "grammar").
   */
  private _taxonomyMatchesTrack(taxonomy: string, track: SkillTrack): boolean {
    return taxonomy === track || taxonomy.startsWith(`${track}/`)
  }

  // ─────────────────────────────────────────────────────────────
  // Step 4 — Lesson selection from concept gaps (concept-aware)
  // ─────────────────────────────────────────────────────────────

  private _selectLessonsFromGaps(
    tasks: PlanTask[],
    gaps: Array<{ conceptId: string; track: SkillTrack; mastery: number; reason: string }>,
    lessons: Lesson[],
    completedTopics: string[],
    trackCount: Partial<Record<SkillTrack, number>>,
    conceptCount: Record<string, number>,
  ): void {
    const { interleavingEnabled, fatigueTrackLimit, fatigueConceptLimit } = this._config

    for (const gap of gaps) {
      if ((trackCount[gap.track] ?? 0) >= fatigueTrackLimit) continue
      if ((conceptCount[gap.conceptId] ?? 0) >= fatigueConceptLimit) continue

      const lessonIds = this._indexer?.getLessonsForConcept(gap.conceptId) ?? []
      if (lessonIds.length === 0) continue

      const available = lessonIds
        .map(id => lessons.find(l => l.id === id))
        .filter(Boolean) as Lesson[]

      const uncompleted = available
        .filter(l => !completedTopics.includes(l.id))
        .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)

      if (uncompleted.length === 0) continue

      const lesson = uncompleted[0]

      if (interleavingEnabled && tasks.length > 0) {
        const lastTask = tasks[tasks.length - 1]
        if (lastTask.track === lesson.track) continue
      }

      const conceptIds = lesson.concepts && lesson.concepts.length > 0
        ? [...lesson.concepts]
        : [gap.conceptId]

      tasks.push({
        id: `lesson-${lesson.id}`,
        type: 'lesson',
        description: `${lesson.title} (${lesson.track})`,
        track: lesson.track,
        lessonId: lesson.id,
        estimatedMinutes: lesson.estimatedMinutes,
        priority: 'medium',
        conceptIds,
        competencyId: lesson.primaryCompetencyId,
        contextDomain: lesson.contextDomain,
        cognitiveOperation: lesson.cognitiveOperation,
        reason: this._masteryReg ? gap.reason : undefined,
        difficulty: this._difficultyTracker
          ? this._difficultyTracker.recommendedDifficulty(gap.conceptId)
          : undefined,
      })

      trackCount[lesson.track] = (trackCount[lesson.track] ?? 0) + 1
      for (const cid of conceptIds) {
        conceptCount[cid] = (conceptCount[cid] ?? 0) + 1
      }
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Step 4 V1 — Lesson selection (fallback, no concept registry)
  // ─────────────────────────────────────────────────────────────

  private _selectLessonsV1(
    tasks: PlanTask[],
    lessons: Lesson[],
    progress: Progress,
    profileLevel: ReturnType<typeof overallLevel>,
    todayStr: string,
    _trackCount: Partial<Record<SkillTrack, number>>,
  ): void {
    const { lesson: mainLesson, track: mainTrack } = selectWeakSkillLesson(
      lessons,
      progress.skillScores,
      progress.completedTopics,
      profileLevel,
    )

    const lessonTracks = new Set<SkillTrack>()

    if (mainLesson) {
      tasks.push({
        id: `lesson-${mainLesson.id}`,
        type: 'lesson',
        description: `${mainLesson.title} (${mainLesson.track})`,
        track: mainLesson.track,
        lessonId: mainLesson.id,
        estimatedMinutes: mainLesson.estimatedMinutes,
        priority: 'medium',
        competencyId: mainLesson.primaryCompetencyId,
        contextDomain: mainLesson.contextDomain,
        cognitiveOperation: mainLesson.cognitiveOperation,
      })
      lessonTracks.add(mainLesson.track)
    }

    for (const track of PRACTICE_TRACKS) {
      if (lessonTracks.has(track)) continue

      const practiceLessons = selectPracticeLessons(
        lessons, track, progress.completedTopics, 1,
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
          competencyId: practice.primaryCompetencyId,
          contextDomain: practice.contextDomain,
          cognitiveOperation: practice.cognitiveOperation,
        })
      } else {
        tasks.push({
          id: `practice-${track}-${todayStr}`,
          type: 'practice',
          track: track as SkillTrack,
          description: `${track.charAt(0).toUpperCase() + track.slice(1)} recall: review recent ${track} notes`,
          estimatedMinutes: 5,
          priority: 'low',
        })
      }
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Step 5 — Difficulty awareness
  // ─────────────────────────────────────────────────────────────

  private _applyDifficulty(tasks: PlanTask[]): void {
    if (!this._difficultyTracker) return

    for (const task of tasks) {
      if (task.type !== 'lesson' && task.type !== 'practice') continue
      if (!task.conceptIds || task.conceptIds.length === 0) continue
      if (task.difficulty !== undefined) continue

      task.difficulty = this._difficultyTracker.recommendedDifficulty(task.conceptIds[0])
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Step 6 — Output task
  // ─────────────────────────────────────────────────────────────

  private _addOutputTask(tasks: PlanTask[], today: Date, todayStr: string, progress: Progress): void {
    const outputDay = today.getDay()
    const adaptiveCompetencies = progress.adaptiveState.competencyMastery
    const weakestCompetencyId = this._competencyReg
      ? this._competencyReg.getAll()
        .sort((a, b) => (adaptiveCompetencies[a.id]?.mastery ?? 0) - (adaptiveCompetencies[b.id]?.mastery ?? 0))[0]?.id
      : undefined
    const weakestCompetency = weakestCompetencyId ? this._competencyReg?.get(weakestCompetencyId) : undefined
    const outputType = weakestCompetency?.track === 'writing'
      ? 'writing'
      : weakestCompetency?.track === 'speaking'
        ? 'speaking'
        : outputDay % 2 === 0 ? 'speaking' : 'writing'
    const contextDomain = this._pickUnderexposedContext(progress)
    const operation = weakestCompetency?.cognitiveOperations[0]

    tasks.push({
      id: `output-${todayStr}`,
      type: 'output',
      description: weakestCompetency
        ? `${outputType.charAt(0).toUpperCase() + outputType.slice(1)} output: practice ${weakestCompetency.name.toLowerCase()}`
        : `${outputType.charAt(0).toUpperCase() + outputType.slice(1)} output: produce at least 2 minutes of spoken English or a short written answer`,
      estimatedMinutes: 15,
      priority: 'high',
      competencyId: weakestCompetency?.id,
      contextDomain,
      cognitiveOperation: operation,
      reason: weakestCompetency ? 'lowest competency mastery' : 'alternating output practice',
    })
  }

  // ─────────────────────────────────────────────────────────────
  // Step 6b — Resource watch/read tasks
  // ─────────────────────────────────────────────────────────────

  private _addResourceTasks(
    tasks: PlanTask[],
    lessons: Lesson[],
    todayStr: string,
    dailyGoal: number,
  ): void {
    if (!this._contentReg) return

    const usedMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0)
    const remaining = dailyGoal - usedMinutes
    if (remaining < 10) return

    // Collect resource refs from lesson tasks via the content registry
    const lessonResources = new Map<string, { resource: Resource; lessonId: string }>()
    for (const task of tasks) {
      if (task.type !== 'lesson' || !task.lessonId) continue
      const refs = this._contentReg.getResourceRefsByLesson(task.lessonId)
      for (const ref of refs) {
        if (!lessonResources.has(ref.resource.id)) {
          lessonResources.set(ref.resource.id, { resource: ref.resource, lessonId: task.lessonId })
        }
      }
    }

    if (lessonResources.size === 0) return

    let budget = 0
    const maxBudget = Math.min(remaining, 20)

    for (const [rid, { resource, lessonId }] of lessonResources) {
      if (budget + 10 > maxBudget) break

      const isRead = resource.type === 'article' || resource.type === 'transcript'
      const taskType: 'watch' | 'read' = isRead ? 'read' : 'watch'

      const lesson = lessons.find(l => l.id === lessonId)
      const conceptIds = lesson?.concepts && lesson.concepts.length > 0 ? [...lesson.concepts] : undefined

      tasks.push({
        id: `${taskType}-${rid}-${todayStr}`,
        type: taskType,
        description: `${taskType === 'watch' ? 'Watch' : 'Read'}: ${resource.title}`,
        resourceId: rid,
        lessonId,
        estimatedMinutes: 10,
        priority: 'low',
        conceptIds,
        competencyId: lesson?.primaryCompetencyId,
        contextDomain: lesson?.contextDomain,
        cognitiveOperation: lesson?.cognitiveOperation,
        reason: `supplementary resource for ${lessonId}`,
      })
      budget += 10
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Step 7 — Fatigue control
  // ─────────────────────────────────────────────────────────────

  private _enforceFatigueLimits(
    _tasks: PlanTask[],
    _trackCount: Partial<Record<SkillTrack, number>>,
    _conceptCount: Record<string, number>,
  ): void {
    // Limits are enforced during insertion in Steps 2-5.
    // This hook exists for post-hoc enforcement in future iterations.
  }

  private _pickUnderexposedContext(progress: Progress): PlanTask['contextDomain'] {
    const entries = Object.entries(progress.adaptiveState.contextExposure)
    if (entries.length === 0) return undefined
    const sorted = entries.sort((a, b) => a[1].exposures - b[1].exposures)
    return sorted[0]?.[0] as PlanTask['contextDomain'] | undefined
  }
}

// ---------------------------------------------------------------------------
// generateAdaptivePlan — standalone wrapper
// ---------------------------------------------------------------------------

export function generateAdaptivePlan(
  input: PlanInput,
  deps?: {
    conceptReg?: ConceptRegistry
    masteryReg?: MasteryRegistry
    indexer?: LessonConceptIndexer
    competencyReg?: CompetencyRegistry
    blueprint?: CurriculumBlueprint
    contentReg?: ContentRegistry
    difficultyTracker?: DifficultyTracker
    config?: Partial<PlannerConfig>
  },
): DailyPlan {
  const planner = new AdaptivePlanner(deps?.config)
  if (deps?.conceptReg) planner.setConceptRegistry(deps.conceptReg)
  if (deps?.masteryReg) planner.setMasteryRegistry(deps.masteryReg)
  if (deps?.indexer) planner.setIndexer(deps.indexer)
  if (deps?.competencyReg) planner.setCompetencyRegistry(deps.competencyReg)
  if (deps?.blueprint) planner.setBlueprint(deps.blueprint)
  if (deps?.contentReg) planner.setContentRegistry(deps.contentReg)
  if (deps?.difficultyTracker) planner.setDifficultyTracker(deps.difficultyTracker)
  return planner.generatePlan(input)
}
