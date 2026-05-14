import type { ConceptRegistry } from './conceptRegistry.js'
import type { Lesson } from './schemas.js'
import type { ContextDomain } from '../schemas/common.js'

export interface ConceptCoverageStats {
  conceptId: string
  conceptName: string
  lessonCount: number
  lessonIds: string[]
  totalLessons: number
  coverageRatio: number
}

export interface LessonDensityStats {
  lessonId: string
  lessonTitle: string
  conceptCount: number
  conceptIds: string[]
}

export interface CoverageDistribution {
  buckets: Array<{ range: string; count: number }>
  totalConcepts: number
  uncoveredCount: number
}

export class LessonConceptIndexer {
  private _conceptToLessons = new Map<string, Set<string>>()
  private _lessonToConcepts = new Map<string, Set<string>>()
  private _competencyToLessons = new Map<string, Set<string>>()
  private _contextToLessons = new Map<ContextDomain, Set<string>>()

  build(
    lessons: Array<Lesson & { packId: string }>,
    _conceptRegistry?: ConceptRegistry,
  ): void {
    this._conceptToLessons.clear()
    this._lessonToConcepts.clear()
    this._competencyToLessons.clear()
    this._contextToLessons.clear()

    for (const lesson of lessons) {
      const lessonConcepts = lesson.concepts ?? []
      const conceptSet = new Set<string>()

      for (const conceptId of lessonConcepts) {
        if (!this._conceptToLessons.has(conceptId)) {
          this._conceptToLessons.set(conceptId, new Set())
        }
        this._conceptToLessons.get(conceptId)!.add(lesson.id)
        conceptSet.add(conceptId)
      }

      this._lessonToConcepts.set(lesson.id, conceptSet)

      if (lesson.primaryCompetencyId) {
        if (!this._competencyToLessons.has(lesson.primaryCompetencyId)) {
          this._competencyToLessons.set(lesson.primaryCompetencyId, new Set())
        }
        this._competencyToLessons.get(lesson.primaryCompetencyId)!.add(lesson.id)
      }

      if (lesson.contextDomain) {
        if (!this._contextToLessons.has(lesson.contextDomain)) {
          this._contextToLessons.set(lesson.contextDomain, new Set())
        }
        this._contextToLessons.get(lesson.contextDomain)!.add(lesson.id)
      }
    }
  }

  getLessonsForConcept(conceptId: string): string[] {
    const set = this._conceptToLessons.get(conceptId)
    return set ? Array.from(set) : []
  }

  getConceptsForLesson(lessonId: string): string[] {
    const set = this._lessonToConcepts.get(lessonId)
    return set ? Array.from(set) : []
  }

  getLessonsForCompetency(competencyId: string): string[] {
    const set = this._competencyToLessons.get(competencyId)
    return set ? Array.from(set) : []
  }

  getLessonsForContext(contextDomain: ContextDomain): string[] {
    const set = this._contextToLessons.get(contextDomain)
    return set ? Array.from(set) : []
  }

  getConceptCoverage(conceptId: string, conceptRegistry?: ConceptRegistry): ConceptCoverageStats {
    const lessons = this.getLessonsForConcept(conceptId)
    const allConcepts = conceptRegistry?.getAll() ?? []
    const concept = allConcepts.find(c => c.id === conceptId)
    const totalLessons = this._lessonToConcepts.size

    return {
      conceptId,
      conceptName: concept?.name ?? conceptId,
      lessonCount: lessons.length,
      lessonIds: lessons,
      totalLessons,
      coverageRatio: totalLessons > 0 ? lessons.length / totalLessons : 0,
    }
  }

  getLessonDensity(lessonId: string): LessonDensityStats {
    const concepts = this.getConceptsForLesson(lessonId)
    return {
      lessonId,
      lessonTitle: '',
      conceptCount: concepts.length,
      conceptIds: concepts,
    }
  }

  getUncoveredConcepts(conceptRegistry: ConceptRegistry): string[] {
    return conceptRegistry
      .getAll()
      .filter(c => !this._conceptToLessons.has(c.id) || this._conceptToLessons.get(c.id)!.size === 0)
      .map(c => c.id)
  }

  getCoverageDistribution(conceptRegistry: ConceptRegistry): CoverageDistribution {
    const allConcepts = conceptRegistry.getAll()
    const counts = allConcepts.map(c => this.getLessonsForConcept(c.id).length)

    const buckets: Array<{ range: string; count: number }> = [
      { range: '0', count: 0 },
      { range: '1-3', count: 0 },
      { range: '4-6', count: 0 },
      { range: '7+', count: 0 },
    ]

    for (const count of counts) {
      if (count === 0) buckets[0].count++
      else if (count <= 3) buckets[1].count++
      else if (count <= 6) buckets[2].count++
      else buckets[3].count++
    }

    return {
      buckets,
      totalConcepts: allConcepts.length,
      uncoveredCount: counts.filter(c => c === 0).length,
    }
  }

  getConceptOverlap(conceptA: string, conceptB: string): string[] {
    const lessonsA = this._conceptToLessons.get(conceptA)
    const lessonsB = this._conceptToLessons.get(conceptB)
    if (!lessonsA || !lessonsB) return []
    return Array.from(lessonsA).filter(id => lessonsB.has(id))
  }

  getAllCoverage(conceptRegistry: ConceptRegistry): ConceptCoverageStats[] {
    return conceptRegistry
      .getAll()
      .map(c => this.getConceptCoverage(c.id, conceptRegistry))
      .sort((a, b) => b.lessonCount - a.lessonCount)
  }
}

let _instance: LessonConceptIndexer | null = null

export function initLessonConceptIndexer(): LessonConceptIndexer {
  if (!_instance) {
    _instance = new LessonConceptIndexer()
  }
  return _instance
}

export function getLessonConceptIndexer(): LessonConceptIndexer {
  if (!_instance) {
    throw new Error('LessonConceptIndexer not initialized. Call initLessonConceptIndexer() first.')
  }
  return _instance
}

export function hasLessonConceptIndexer(): boolean {
  return _instance !== null
}

export function resetLessonConceptIndexer(): void {
  _instance = null
}
