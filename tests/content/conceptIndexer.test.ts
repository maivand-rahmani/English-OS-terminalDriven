import { describe, it, expect, beforeEach } from 'vitest'
import { LessonConceptIndexer } from '../../src/core/content/conceptIndexer.js'
import { ContentRegistry, resetRegistry } from '../../src/core/content/registry.js'
import { ConceptRegistry } from '../../src/core/content/conceptRegistry.js'
import type { Lesson } from '../../src/core/content/schemas.js'

type LessonWithPack = Lesson & { packId: string }

function makeLesson(id: string, overrides?: Partial<LessonWithPack>): LessonWithPack {
  return {
    id,
    title: `Lesson ${id}`,
    level: 'B1',
    track: 'grammar',
    estimatedMinutes: 20,
    tags: [],
    concepts: [],
    prerequisites: [],
    explanation: { english: 'Test' },
    examples: [],
    checklist: [],
    exercises: [],
    packId: 'test-pack',
    ...overrides,
  }
}

function makeConcept(id: string) {
  return {
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    taxonomy: `grammar/${id}`,
    level: 'A2' as const,
    prerequisites: [] as string[],
    reinforces: [] as string[],
    contrasts: [] as string[],
    difficulty: 2,
  }
}

describe('LessonConceptIndexer — build', () => {
  it('build indexes lessons by concept', () => {
    const indexer = new LessonConceptIndexer()
    const contentReg = new ContentRegistry()
    const conceptReg = new ConceptRegistry()

    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))

    const lessons = [
      makeLesson('l1', { concepts: ['tenses'] }),
      makeLesson('l2', { concepts: ['tenses', 'verbs'] }),
    ]

    indexer.build(lessons, conceptReg)
    expect(indexer.getLessonsForConcept('tenses').sort()).toEqual(['l1', 'l2'])
    expect(indexer.getLessonsForConcept('verbs')).toEqual(['l2'])
  })

  it('build works with empty registries', () => {
    const indexer = new LessonConceptIndexer()
    indexer.build([], new ConceptRegistry())
    expect(indexer.getLessonsForConcept('any')).toEqual([])
  })

  it('build skips missing concepts gracefully', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))

    const lessons = [makeLesson('l1', { concepts: ['tenses', 'nonexistent'] })]
    indexer.build(lessons, conceptReg)

    expect(indexer.getLessonsForConcept('tenses')).toEqual(['l1'])
    expect(indexer.getLessonsForConcept('nonexistent')).toEqual(['l1'])
  })

  it('build rebuild clears previous index', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))

    indexer.build([makeLesson('l1', { concepts: ['tenses'] })], conceptReg)
    expect(indexer.getLessonsForConcept('tenses')).toEqual(['l1'])

    indexer.build([makeLesson('l2', { concepts: ['verbs'] })], conceptReg)
    expect(indexer.getLessonsForConcept('tenses')).toEqual([])
    expect(indexer.getLessonsForConcept('verbs')).toEqual(['l2'])
  })

  it('indexes lessons by competency and context', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))

    indexer.build([
      makeLesson('l1', {
        concepts: ['tenses'],
        primaryCompetencyId: 'b1-narrate-experiences-and-plans',
        contextDomain: 'travel',
      }),
    ], conceptReg)

    expect(indexer.getLessonsForCompetency('b1-narrate-experiences-and-plans')).toEqual(['l1'])
    expect(indexer.getLessonsForContext('travel')).toEqual(['l1'])
  })
})

describe('LessonConceptIndexer — getLessonsForConcept', () => {
  it('returns lessons for a concept', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    indexer.build([makeLesson('l1', { concepts: ['tenses'] })], conceptReg)
    expect(indexer.getLessonsForConcept('tenses')).toEqual(['l1'])
  })

  it('returns empty for unknown concept', () => {
    const indexer = new LessonConceptIndexer()
    expect(indexer.getLessonsForConcept('unknown')).toEqual([])
  })

  it('returns empty for concept with no lessons', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    indexer.build([], conceptReg)
    expect(indexer.getLessonsForConcept('tenses')).toEqual([])
  })
})

describe('LessonConceptIndexer — getConceptsForLesson', () => {
  it('returns concepts for a lesson', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))
    indexer.build([makeLesson('l1', { concepts: ['tenses', 'verbs'] })], conceptReg)
    const concepts = indexer.getConceptsForLesson('l1')
    expect(concepts).toContain('tenses')
    expect(concepts).toContain('verbs')
  })

  it('returns empty for unknown lesson', () => {
    const indexer = new LessonConceptIndexer()
    expect(indexer.getConceptsForLesson('unknown')).toEqual([])
  })

  it('returns empty for lesson with empty concepts', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    indexer.build([makeLesson('l1')], conceptReg)
    expect(indexer.getConceptsForLesson('l1')).toEqual([])
  })
})

describe('LessonConceptIndexer — getConceptCoverage', () => {
  it('returns stats for covered concept', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))
    indexer.build([
      makeLesson('l1', { concepts: ['tenses'] }),
      makeLesson('l2', { concepts: ['tenses', 'verbs'] }),
    ], conceptReg)

    const stats = indexer.getConceptCoverage('tenses', conceptReg)
    expect(stats.conceptId).toBe('tenses')
    expect(stats.lessonCount).toBe(2)
    expect(stats.lessonIds).toContain('l1')
    expect(stats.lessonIds).toContain('l2')
    expect(stats.totalLessons).toBe(2)
    expect(stats.coverageRatio).toBe(1)
  })

  it('returns zero coverage for concept not in registry', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    indexer.build([], conceptReg)
    const stats = indexer.getConceptCoverage('tenses', conceptReg)
    expect(stats.coverageRatio).toBe(0)
    expect(stats.lessonCount).toBe(0)
  })

  it('calculates coverageRatio correctly when partial', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))
    conceptReg.add(makeConcept('nouns'))
    indexer.build([
      makeLesson('l1', { concepts: ['tenses'] }),
    ], conceptReg)

    const stats = indexer.getConceptCoverage('tenses', conceptReg)
    expect(stats.totalLessons).toBe(1)
    expect(stats.coverageRatio).toBe(1) // this concept covered by all lessons

    const verbsStats = indexer.getConceptCoverage('verbs', conceptReg)
    expect(verbsStats.coverageRatio).toBe(0)
    expect(verbsStats.lessonCount).toBe(0)
  })
})

describe('LessonConceptIndexer — getLessonDensity', () => {
  it('returns density for a lesson with concepts', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))
    indexer.build([makeLesson('l1', { concepts: ['tenses', 'verbs'] })], conceptReg)
    const density = indexer.getLessonDensity('l1')
    expect(density.lessonId).toBe('l1')
    expect(density.conceptCount).toBe(2)
  })

  it('returns zero density for lesson with no concepts', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    indexer.build([makeLesson('l1')], conceptReg)
    const density = indexer.getLessonDensity('l1')
    expect(density.conceptCount).toBe(0)
    expect(density.conceptIds).toEqual([])
  })

  it('returns density for unknown lesson', () => {
    const indexer = new LessonConceptIndexer()
    const density = indexer.getLessonDensity('unknown')
    expect(density.conceptCount).toBe(0)
  })
})

describe('LessonConceptIndexer — uncovered and orphans', () => {
  it('getUncoveredConcepts returns concepts with no lessons', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))
    conceptReg.add(makeConcept('nouns'))
    indexer.build([makeLesson('l1', { concepts: ['tenses'] })], conceptReg)
    const uncovered = indexer.getUncoveredConcepts(conceptReg)
    expect(uncovered).toContain('verbs')
    expect(uncovered).toContain('nouns')
    expect(uncovered).not.toContain('tenses')
  })

  it('returns empty when all concepts covered', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    indexer.build([makeLesson('l1', { concepts: ['tenses'] })], conceptReg)
    expect(indexer.getUncoveredConcepts(conceptReg)).toEqual([])
  })
})

describe('LessonConceptIndexer — coverage distribution', () => {
  it('returns correct bucket counts', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('a'))
    conceptReg.add(makeConcept('b'))
    conceptReg.add(makeConcept('c'))
    indexer.build([
      makeLesson('l1', { concepts: ['a'] }),
      makeLesson('l2', { concepts: ['a', 'b'] }),
    ], conceptReg)

    const dist = indexer.getCoverageDistribution(conceptReg)
    expect(dist.totalConcepts).toBe(3)
    expect(dist.uncoveredCount).toBe(1) // c has no lessons
    const zeroBucket = dist.buckets.find(b => b.range === '0')
    expect(zeroBucket).toBeDefined()
    expect(zeroBucket!.count).toBeGreaterThanOrEqual(1)
  })
})

describe('LessonConceptIndexer — concept overlap', () => {
  it('returns shared lessons between two concepts', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('a'))
    conceptReg.add(makeConcept('b'))
    indexer.build([
      makeLesson('l1', { concepts: ['a', 'b'] }),
      makeLesson('l2', { concepts: ['a'] }),
    ], conceptReg)

    const overlap = indexer.getConceptOverlap('a', 'b')
    expect(overlap).toEqual(['l1'])
  })

  it('returns empty for disjoint concepts', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('a'))
    conceptReg.add(makeConcept('b'))
    indexer.build([
      makeLesson('l1', { concepts: ['a'] }),
      makeLesson('l2', { concepts: ['b'] }),
    ], conceptReg)
    expect(indexer.getConceptOverlap('a', 'b')).toEqual([])
  })

  it('returns empty for unknown concepts', () => {
    const indexer = new LessonConceptIndexer()
    expect(indexer.getConceptOverlap('a', 'b')).toEqual([])
  })
})

describe('LessonConceptIndexer — getAllCoverage', () => {
  it('returns all coverage stats sorted by lessonCount desc', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('a'))
    conceptReg.add(makeConcept('b'))
    indexer.build([
      makeLesson('l1', { concepts: ['a'] }),
      makeLesson('l2', { concepts: ['a'] }),
      makeLesson('l3', { concepts: ['b'] }),
    ], conceptReg)

    const all = indexer.getAllCoverage(conceptReg)
    expect(all.length).toBe(2)
    expect(all[0].conceptId).toBe('a')
    expect(all[1].conceptId).toBe('b')
  })

  it('returns empty for empty registry', () => {
    const indexer = new LessonConceptIndexer()
    expect(indexer.getAllCoverage(new ConceptRegistry())).toEqual([])
  })
})

describe('LessonConceptIndexer — empty state', () => {
  it('all operations work without build', () => {
    const indexer = new LessonConceptIndexer()
    const reg = new ConceptRegistry()
    expect(indexer.getLessonsForConcept('any')).toEqual([])
    expect(indexer.getConceptsForLesson('any')).toEqual([])
    expect(indexer.getUncoveredConcepts(reg)).toEqual([])
    expect(indexer.getAllCoverage(reg)).toEqual([])
    expect(indexer.getConceptOverlap('a', 'b')).toEqual([])
    expect(indexer.getLessonDensity('any').conceptCount).toBe(0)
  })
})

describe('LessonConceptIndexer — rebuild', () => {
  it('rebuild replaces old index', () => {
    const indexer = new LessonConceptIndexer()
    const conceptReg = new ConceptRegistry()
    conceptReg.add(makeConcept('tenses'))
    conceptReg.add(makeConcept('verbs'))

    indexer.build([makeLesson('l1', { concepts: ['tenses'] })], conceptReg)
    expect(indexer.getLessonsForConcept('tenses')).toEqual(['l1'])

    indexer.build([makeLesson('l2', { concepts: ['verbs'] })], conceptReg)
    expect(indexer.getLessonsForConcept('tenses')).toEqual([])
    expect(indexer.getLessonsForConcept('verbs')).toEqual(['l2'])
  })
})
