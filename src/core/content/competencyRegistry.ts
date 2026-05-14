import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import {
  CefrLevelSchema,
  SkillTrackSchema,
  CognitiveOperationSchema,
  ContextDomainSchema,
} from '../schemas/common.js'
import type {
  CefrLevel,
  SkillTrack,
  CognitiveOperation,
  ContextDomain,
} from '../schemas/common.js'
import type { IntegrityIssue } from './registry.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const CompetencySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  level: CefrLevelSchema,
  track: SkillTrackSchema,
  prerequisites: z.array(z.string()).default([]),
  supportingConcepts: z.array(z.string()).default([]),
  cognitiveOperations: z.array(CognitiveOperationSchema).default([]),
  contextDomains: z.array(ContextDomainSchema).default([]),
})

export type Competency = z.infer<typeof CompetencySchema>

export class CompetencyRegistry {
  private _competenciesById = new Map<string, Competency>()
  private _competencyIds: string[] = []
  private _byLevel = new Map<CefrLevel, string[]>()
  private _byTrack = new Map<SkillTrack, string[]>()
  private _prereqReverse = new Map<string, Set<string>>()

  add(competency: Competency): void {
    const existing = this._competenciesById.get(competency.id)
    if (existing) {
      this._removeIndexes(existing)
    }

    this._competenciesById.set(competency.id, competency)
    this._addIndexes(competency)
  }

  get(id: string): Competency | undefined {
    return this._competenciesById.get(id)
  }

  has(id: string): boolean {
    return this._competenciesById.has(id)
  }

  getAll(): Competency[] {
    return this._competencyIds.map(id => this._competenciesById.get(id)!).filter(Boolean)
  }

  getByLevel(level: CefrLevel): Competency[] {
    return (this._byLevel.get(level) ?? []).map(id => this._competenciesById.get(id)!).filter(Boolean)
  }

  getByTrack(track: SkillTrack): Competency[] {
    return (this._byTrack.get(track) ?? []).map(id => this._competenciesById.get(id)!).filter(Boolean)
  }

  getDependents(id: string): string[] {
    return Array.from(this._prereqReverse.get(id) ?? [])
  }

  getPrerequisites(id: string): string[] {
    return this._competenciesById.get(id)?.prerequisites ?? []
  }

  validate(): IntegrityIssue[] {
    const issues: IntegrityIssue[] = []
    const ids = new Set(this._competencyIds)

    for (const competency of this.getAll()) {
      for (const prereq of competency.prerequisites) {
        if (!ids.has(prereq)) {
          issues.push({
            type: 'error',
            message: `Competency "${competency.id}" references missing prerequisite "${prereq}"`,
          })
        }
      }

      if (competency.prerequisites.includes(competency.id)) {
        issues.push({
          type: 'error',
          message: `Competency "${competency.id}" references itself as a prerequisite`,
        })
      }
    }

    return issues
  }

  private _addIndexes(competency: Competency): void {
    this._competencyIds = Array.from(new Set([...this._competencyIds, competency.id])).sort()

    if (!this._byLevel.has(competency.level)) {
      this._byLevel.set(competency.level, [])
    }
    this._byLevel.set(
      competency.level,
      Array.from(new Set([...(this._byLevel.get(competency.level) ?? []), competency.id])).sort(),
    )

    if (!this._byTrack.has(competency.track)) {
      this._byTrack.set(competency.track, [])
    }
    this._byTrack.set(
      competency.track,
      Array.from(new Set([...(this._byTrack.get(competency.track) ?? []), competency.id])).sort(),
    )

    for (const prereq of competency.prerequisites) {
      if (!this._prereqReverse.has(prereq)) {
        this._prereqReverse.set(prereq, new Set())
      }
      this._prereqReverse.get(prereq)!.add(competency.id)
    }
  }

  private _removeIndexes(competency: Competency): void {
    this._competencyIds = this._competencyIds.filter(id => id !== competency.id)
    this._byLevel.set(competency.level, (this._byLevel.get(competency.level) ?? []).filter(id => id !== competency.id))
    this._byTrack.set(competency.track, (this._byTrack.get(competency.track) ?? []).filter(id => id !== competency.id))

    for (const prereq of competency.prerequisites) {
      const reverse = this._prereqReverse.get(prereq)
      if (!reverse) continue
      reverse.delete(competency.id)
      if (reverse.size === 0) {
        this._prereqReverse.delete(prereq)
      }
    }
  }
}

let _instance: CompetencyRegistry | null = null

export function initCompetencyRegistry(): CompetencyRegistry {
  if (!_instance) {
    _instance = new CompetencyRegistry()
    try {
      const raw = readFileSync(join(__dirname, 'data', 'competencies.json'), 'utf-8')
      const parsed = CompetencySchema.array().parse(JSON.parse(raw))
      for (const competency of parsed) {
        _instance.add(competency)
      }
    } catch {
      // Keep an empty registry when canonical data is unavailable.
    }
  }
  return _instance
}

export function getCompetencyRegistry(): CompetencyRegistry {
  if (!_instance) {
    throw new Error('CompetencyRegistry not initialized. Call initCompetencyRegistry() first.')
  }
  return _instance
}

export function hasCompetencyRegistry(): boolean {
  return _instance !== null
}

export function resetCompetencyRegistry(): void {
  _instance = null
}
