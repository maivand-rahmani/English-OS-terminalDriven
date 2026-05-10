import { z } from 'zod'
import type { CefrLevel, SkillTrack } from '../schemas/common.js'
import { CefrLevelSchema, SkillTrackSchema } from '../schemas/common.js'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IntegrityIssue } from './registry.js'
import type { ConceptRegistry } from './conceptRegistry.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

// ── Schemas ──

export const SkillDomainSchema = z.object({
  skill: SkillTrackSchema,
  competencies: z.array(z.string()).min(1),
  keyDescriptors: z.array(z.string()).min(1),
})

export type SkillDomain = z.infer<typeof SkillDomainSchema>

export const ReviewPrioritySchema = z.enum(['core', 'important', 'supplementary'])

export type ReviewPriority = z.infer<typeof ReviewPrioritySchema>

export const ConceptOrderingEntrySchema = z.object({
  conceptId: z.string(),
  order: z.number().int().min(0),
  requiredForLevelUp: z.boolean(),
  reviewPriority: ReviewPrioritySchema,
})

export type ConceptOrderingEntry = z.infer<typeof ConceptOrderingEntrySchema>

export const CefrLevelRoadmapSchema = z.object({
  level: CefrLevelSchema,
  label: z.string(),
  description: z.string(),
  skillDomains: z.array(SkillDomainSchema),
  conceptOrdering: z.array(ConceptOrderingEntrySchema),
  estimatedHours: z.number().int().min(0),
})

export type CefrLevelRoadmap = z.infer<typeof CefrLevelRoadmapSchema>

export const SkillBoundarySchema = z.object({
  skill: SkillTrackSchema,
  fromLevel: CefrLevelSchema,
  toLevel: CefrLevelSchema,
  distinguishingFeatures: z.array(z.string()).min(1),
  newCompetencies: z.array(z.string()).min(1),
})

export type SkillBoundary = z.infer<typeof SkillBoundarySchema>

export const LevelTransitionSchema = z.object({
  fromLevel: CefrLevelSchema,
  toLevel: CefrLevelSchema,
  masteryThreshold: z.number().min(0).max(1),
  requiredConcepts: z.array(z.string()),
  minimumPracticeHours: z.number().int().min(0),
  minDays: z.number().int().min(0),
  recommendedDays: z.number().int().min(0),
})

export type LevelTransition = z.infer<typeof LevelTransitionSchema>

export const ReviewIntervalSchema = z.object({
  level: CefrLevelSchema,
  difficultyMin: z.number().int().min(1).max(10),
  difficultyMax: z.number().int().min(1).max(10),
  intervals: z.array(z.number().min(0)),
  decayFactor: z.number().min(0).max(1),
})

export type ReviewInterval = z.infer<typeof ReviewIntervalSchema>

export const SkillWeightingSchema = z.object({
  level: CefrLevelSchema,
  weights: z.record(SkillTrackSchema, z.number().min(0).max(1)),
  focusAreas: z.array(SkillTrackSchema),
})

export type SkillWeighting = z.infer<typeof SkillWeightingSchema>

export const CurriculumBlueprintSchema = z.object({
  id: z.string(),
  version: z.string(),
  roadmap: z.array(CefrLevelRoadmapSchema),
  boundaries: z.array(SkillBoundarySchema),
  transitions: z.array(LevelTransitionSchema),
  reviewIntervals: z.array(ReviewIntervalSchema),
  skillWeights: z.array(SkillWeightingSchema),
})

export type CurriculumBlueprintData = z.infer<typeof CurriculumBlueprintSchema>

// ── CurriculumBlueprint ──

export class CurriculumBlueprint {
  // Raw data
  private _data: CurriculumBlueprintData

  // Indexes
  private _roadmapByLevel = new Map<CefrLevel, CefrLevelRoadmap>()
  private _transitionsByFromLevel = new Map<CefrLevel, LevelTransition>()
  private _intervalsByLevel = new Map<CefrLevel, ReviewInterval[]>()
  private _weightsByLevel = new Map<CefrLevel, SkillWeighting>()

  constructor(blueprint: CurriculumBlueprintData) {
    const parsed = CurriculumBlueprintSchema.parse(blueprint)
    this._data = parsed

    // Build roadmap index
    for (const road of parsed.roadmap) {
      this._roadmapByLevel.set(road.level, road)
    }

    // Build transition index
    for (const t of parsed.transitions) {
      this._transitionsByFromLevel.set(t.fromLevel, t)
    }

    // Build review intervals index
    for (const interval of parsed.reviewIntervals) {
      if (!this._intervalsByLevel.has(interval.level)) {
        this._intervalsByLevel.set(interval.level, [])
      }
      this._intervalsByLevel.get(interval.level)!.push(interval)
    }

    // Build skill weights index
    for (const w of parsed.skillWeights) {
      this._weightsByLevel.set(w.level, w)
    }
  }

  // ── Roadmaps ──

  getRoadmap(level?: CefrLevel): CefrLevelRoadmap | CefrLevelRoadmap[] {
    if (level) {
      const found = this._roadmapByLevel.get(level)
      if (!found) return [] as unknown as CefrLevelRoadmap
      return found
    }
    return Array.from(this._roadmapByLevel.values())
  }

  // ── Concept ordering ──

  getConceptOrdering(level: CefrLevel): ConceptOrderingEntry[] {
    const road = this._roadmapByLevel.get(level)
    if (!road) return []
    return [...road.conceptOrdering].sort((a, b) => a.order - b.order)
  }

  getCoreConcepts(level: CefrLevel): string[] {
    const road = this._roadmapByLevel.get(level)
    if (!road) return []
    return road.conceptOrdering
      .filter(e => e.reviewPriority === 'core')
      .map(e => e.conceptId)
  }

  // ── Boundaries ──

  getBoundaries(fromLevel: CefrLevel, skill?: SkillTrack): SkillBoundary[] {
    const results = this._data.boundaries.filter(b => b.fromLevel === fromLevel)
    if (skill) {
      return results.filter(b => b.skill === skill)
    }
    return results
  }

  // ── Transitions ──

  getTransition(fromLevel: CefrLevel): LevelTransition | undefined {
    return this._transitionsByFromLevel.get(fromLevel)
  }

  // ── Review intervals ──

  getReviewIntervals(level: CefrLevel, difficulty: number): number[] {
    const intervals = this._intervalsByLevel.get(level)
    if (!intervals) return []
    const match = intervals.find(
      i => difficulty >= i.difficultyMin && difficulty <= i.difficultyMax,
    )
    return match ? [...match.intervals] : []
  }

  // ── Skill weights ──

  getSkillWeights(level: CefrLevel): Record<SkillTrack, number> {
    const w = this._weightsByLevel.get(level)
    if (!w) return {} as Record<SkillTrack, number>
    return { ...w.weights }
  }

  getSkillWeighting(level: CefrLevel): SkillWeighting | undefined {
    return this._weightsByLevel.get(level)
  }

  // ── Estimated hours ──

  getEstimatedHours(level: CefrLevel): number {
    const road = this._roadmapByLevel.get(level)
    return road?.estimatedHours ?? 0
  }

  // ── Progression path ──

  getProgressionPath(): CefrLevel[] {
    return this._data.roadmap.map(r => r.level)
  }

  // ── Validation ──

  validate(conceptReg?: ConceptRegistry): IntegrityIssue[] {
    const issues: IntegrityIssue[] = []

    // Check transition continuity
    const levels = this.getProgressionPath()
    for (let i = 0; i < levels.length - 1; i++) {
      const from = levels[i]
      const to = levels[i + 1]
      const transition = this._transitionsByFromLevel.get(from)
      if (!transition) {
        issues.push({
          type: 'warning',
          message: `Missing transition from "${from}" to "${to}"`,
        })
      } else if (transition.toLevel !== to) {
        issues.push({
          type: 'error',
          message: `Transition from "${from}" points to "${transition.toLevel}" but expected "${to}"`,
        })
      }
    }

    // Check boundaries continuity
    for (let i = 0; i < levels.length - 1; i++) {
      const from = levels[i]
      const to = levels[i + 1]
      const boundaries = this._data.boundaries.filter(b => b.fromLevel === from)
      if (boundaries.length === 0) {
        issues.push({
          type: 'warning',
          message: `No skill boundaries defined from "${from}" to "${to}"`,
        })
      }
      for (const b of boundaries) {
        if (b.toLevel !== to) {
          issues.push({
            type: 'warning',
            message: `Boundary from "${from}" has skill "${b.skill}" pointing to "${b.toLevel}" but expected "${to}"`,
          })
        }
      }
    }

    // Check skill weights cover all levels
    for (const level of levels) {
      if (!this._weightsByLevel.has(level)) {
        issues.push({
          type: 'warning',
          message: `Missing skill weighting for level "${level}"`,
        })
      }
    }

    // Verify concept IDs against registry if provided
    if (conceptReg) {
      for (const road of this._data.roadmap) {
        for (const entry of road.conceptOrdering) {
          if (!conceptReg.has(entry.conceptId)) {
            issues.push({
              type: 'error',
              message: `Concept "${entry.conceptId}" referenced in "${road.level}" roadmap not found in ConceptRegistry`,
            })
          }
        }
      }
    }

    return issues
  }

  // ── Serialization ──

  toJSON(): CurriculumBlueprintData {
    return { ...this._data }
  }
}

// ── Module-level singleton ──

let _instance: CurriculumBlueprint | null = null

export function initCurriculumBlueprint(blueprint?: CurriculumBlueprintData): CurriculumBlueprint {
  if (!_instance) {
    _instance = blueprint
      ? new CurriculumBlueprint(blueprint)
      : createDefaultBlueprint()
  }
  return _instance
}

export function getCurriculumBlueprint(): CurriculumBlueprint {
  if (!_instance) {
    throw new Error('CurriculumBlueprint not initialized. Call initCurriculumBlueprint() first.')
  }
  return _instance
}

export function hasCurriculumBlueprint(): boolean {
  return _instance !== null
}

export function resetCurriculumBlueprint(): void {
  _instance = null
}

// ── Default blueprint factory ──

export function createDefaultBlueprint(): CurriculumBlueprint {
  const raw = readFileSync(join(__dirname, 'data', 'curriculum-blueprint.json'), 'utf-8')
  const data = CurriculumBlueprintSchema.parse(JSON.parse(raw))
  return new CurriculumBlueprint(data)
}
