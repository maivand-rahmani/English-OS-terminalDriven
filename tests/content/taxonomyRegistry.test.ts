import { describe, it, expect } from 'vitest'
import { TaxonomyRegistry } from '../../src/core/content/taxonomyRegistry.js'
import type { Lesson } from '../../src/core/content/schemas.js'

type LessonWithPack = Lesson & { packId: string }

function makeLesson(id: string, tags: string[] = []): LessonWithPack {
  return {
    id,
    title: `Lesson ${id}`,
    level: 'B1',
    track: 'grammar',
    estimatedMinutes: 20,
    tags,
    prerequisites: [],
    explanation: { english: 'Test' },
    examples: [],
    checklist: [],
    exercises: [],
    packId: 'test-pack',
  }
}

function makeEntry(overrides?: Partial<{
  id: string
  label: string
  parentId: string
  aliases: string[]
  description: string
}>): {
  id: string
  label: string
  parentId?: string
  aliases: string[]
  description?: string
} {
  return {
    id: 'grammar-tenses',
    label: 'Tenses',
    aliases: [],
    ...overrides,
  }
}

describe('TaxonomyRegistry — CRUD', () => {
  it('add stores entry and get retrieves it', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry())
    const entry = reg.get('grammar-tenses')
    expect(entry).toBeDefined()
    expect(entry!.label).toBe('Tenses')
  })

  it('add overwrites entry with same ID', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ label: 'First' }))
    reg.add(makeEntry({ label: 'Second' }))
    expect(reg.get('grammar-tenses')!.label).toBe('Second')
  })

  it('get returns undefined for non-existent ID', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.get('nonexistent')).toBeUndefined()
  })

  it('has returns correct boolean', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.has('grammar-tenses')).toBe(false)
    reg.add(makeEntry())
    expect(reg.has('grammar-tenses')).toBe(true)
  })

  it('getAll returns all entries', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'a' }))
    reg.add(makeEntry({ id: 'b' }))
    reg.add(makeEntry({ id: 'c' }))
    expect(reg.getAll().length).toBe(3)
  })

  it('remove deletes entry and returns true', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry())
    expect(reg.remove('grammar-tenses')).toBe(true)
    expect(reg.has('grammar-tenses')).toBe(false)
  })

  it('remove returns false for non-existent entry', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.remove('nonexistent')).toBe(false)
  })

  it('clear empties all entries', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'a' }))
    reg.add(makeEntry({ id: 'b' }))
    reg.clear()
    expect(reg.getAll()).toEqual([])
    expect(reg.getRoots()).toEqual([])
  })
})

describe('TaxonomyRegistry — hierarchy', () => {
  it('getChildren returns direct children', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'present', parentId: 'tenses' }))
    reg.add(makeEntry({ id: 'past', parentId: 'tenses' }))
    const children = reg.getChildren('tenses')
    expect(children.length).toBe(2)
    expect(children.map(c => c.id).sort()).toEqual(['past', 'present'])
  })

  it('getParent returns parent entry', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'present', parentId: 'tenses' }))
    const parent = reg.getParent('present')
    expect(parent).toBeDefined()
    expect(parent!.id).toBe('tenses')
  })

  it('getParent returns undefined for root', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    expect(reg.getParent('tenses')).toBeUndefined()
  })

  it('getAncestors returns full chain to root', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'grammar' }))
    reg.add(makeEntry({ id: 'tenses', parentId: 'grammar' }))
    reg.add(makeEntry({ id: 'present', parentId: 'tenses' }))
    const ancestors = reg.getAncestors('present')
    expect(ancestors.map(a => a.id)).toEqual(['tenses', 'grammar'])
  })

  it('getAncestors returns empty for root', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    expect(reg.getAncestors('tenses')).toEqual([])
  })

  it('getDescendants returns all nested children', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'grammar' }))
    reg.add(makeEntry({ id: 'tenses', parentId: 'grammar' }))
    reg.add(makeEntry({ id: 'present', parentId: 'tenses' }))
    const descendants = reg.getDescendants('grammar')
    expect(descendants.map(d => d.id).sort()).toEqual(['present', 'tenses'])
  })

  it('getRoots returns entries without parent', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'grammar' }))
    reg.add(makeEntry({ id: 'vocabulary' }))
    reg.add(makeEntry({ id: 'tenses', parentId: 'grammar' }))
    const roots = reg.getRoots()
    expect(roots.length).toBe(2)
    expect(roots.map(r => r.id).sort()).toEqual(['grammar', 'vocabulary'])
  })
})

describe('TaxonomyRegistry — aliases', () => {
  it('resolveAlias returns canonical ID for known alias', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses', aliases: ['verb tenses', 'tense system'] }))
    expect(reg.resolveAlias('verb tenses')).toBe('tenses')
    expect(reg.resolveAlias('tense system')).toBe('tenses')
  })

  it('resolveAlias returns undefined for unknown alias', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.resolveAlias('unknown')).toBeUndefined()
  })

  it('resolveAlias also matches the entry ID itself', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    expect(reg.resolveAlias('tenses')).toBe('tenses')
  })

  it('first-registered-wins for duplicate aliases', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses', aliases: ['duplicate'] }))
    reg.add(makeEntry({ id: 'verbs', aliases: ['duplicate'] }))
    expect(reg.resolveAlias('duplicate')).toBe('tenses')
  })
})

describe('TaxonomyRegistry — indexing', () => {
  it('indexLesson matches tags to taxonomy entries', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'present', aliases: ['present tense'] }))

    const matched = reg.indexLesson('lesson-1', ['tenses', 'present tense'])
    expect(matched).toContain('tenses')
    expect(matched).toContain('present')
  })

  it('indexLesson returns empty for no matches', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    expect(reg.indexLesson('lesson-1', ['unknown-tag'])).toEqual([])
  })

  it('indexAllLessons processes all lessons', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))

    const lessons = [makeLesson('l1', ['tenses']), makeLesson('l2', ['tenses'])]
    reg.indexAllLessons(lessons)

    expect(reg.getLessonsForTopic('tenses').sort()).toEqual(['l1', 'l2'])
  })

  it('indexAllLessons skips non-matching tags', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))

    const lessons = [makeLesson('l1', ['unknown-tag'])]
    reg.indexAllLessons(lessons)

    expect(reg.getLessonsForTopic('tenses')).toEqual([])
  })

  it('getLessonsForTopic returns indexed lesson IDs', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.indexLesson('l1', ['tenses'])
    reg.indexLesson('l2', ['tenses'])
    expect(reg.getLessonsForTopic('tenses').sort()).toEqual(['l1', 'l2'])
  })

  it('getLessonsForTopic returns empty for unindexed topic', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.getLessonsForTopic('nonexistent')).toEqual([])
  })

  it('getTopicsForLesson returns taxonomy IDs for a lesson', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'verbs' }))
    reg.indexLesson('l1', ['tenses', 'verbs'])
    expect(reg.getTopicsForLesson('l1').sort()).toEqual(['tenses', 'verbs'])
  })

  it('getTopicsForLesson returns empty for unindexed lesson', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.getTopicsForLesson('l1')).toEqual([])
  })
})

describe('TaxonomyRegistry — search', () => {
  it('search finds entries by label substring', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses', label: 'Verb Tenses' }))
    reg.add(makeEntry({ id: 'vocab', label: 'Vocabulary' }))
    const results = reg.search('Tense')
    expect(results.length).toBe(1)
    expect(results[0].id).toBe('tenses')
  })

  it('search finds entries by alias substring', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses', aliases: ['verb tenses'] }))
    const results = reg.search('verb')
    expect(results.length).toBe(1)
    expect(results[0].id).toBe('tenses')
  })

  it('search returns empty for no match', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    expect(reg.search('nonexistent')).toEqual([])
  })

  it('search is case-insensitive', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses', label: 'Verb Tenses' }))
    expect(reg.search('verb tenses').length).toBe(1)
    expect(reg.search('VERB').length).toBe(1)
  })
})

describe('TaxonomyRegistry — validation', () => {
  it('validate catches orphan parent references', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'present', parentId: 'nonexistent' }))
    const issues = reg.validate()
    expect(issues.length).toBeGreaterThanOrEqual(1)
    expect(issues.some(i => i.message.includes('nonexistent'))).toBe(true)
  })

  it('validate does not flag valid parent', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'grammar' }))
    reg.add(makeEntry({ id: 'tenses', parentId: 'grammar' }))
    const issues = reg.validate()
    expect(issues.filter(i => i.type === 'error')).toEqual([])
  })

  it('validate warns about potential hierarchy cycles', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'a', parentId: 'b' }))
    reg.add(makeEntry({ id: 'b', parentId: 'a' }))
    const issues = reg.validate()
    const cycleIssues = issues.filter(i => i.message.toLowerCase().includes('circular'))
    expect(cycleIssues.length).toBeGreaterThanOrEqual(1)
  })

  it('validate warns about self-referencing parent', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'a', parentId: 'a' }))
    const issues = reg.validate()
    expect(issues.length).toBeGreaterThanOrEqual(1)
  })

  it('validate returns no issues for empty registry', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.validate()).toEqual([])
  })
})

describe('TaxonomyRegistry — analytics', () => {
  it('getTopicCoverage returns lesson counts per topic', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'verbs' }))
    reg.indexLesson('l1', ['tenses'])
    reg.indexLesson('l2', ['tenses'])
    reg.indexLesson('l3', ['verbs'])

    const coverage = reg.getTopicCoverage()
    expect(coverage.length).toBe(2)
    expect(coverage.find(c => c.topicId === 'tenses')!.lessonCount).toBe(2)
    expect(coverage.find(c => c.topicId === 'verbs')!.lessonCount).toBe(1)
  })

  it('getTopicCoverage returns empty for empty registry', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.getTopicCoverage()).toEqual([])
  })

  it('getUncoveredTopics returns topics with zero lessons', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'verbs' }))
    reg.indexLesson('l1', ['tenses'])

    const uncovered = reg.getUncoveredTopics()
    expect(uncovered.length).toBe(1)
    expect(uncovered[0].id).toBe('verbs')
  })

  it('getUncoveredTopics returns all topics when none indexed', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.add(makeEntry({ id: 'verbs' }))
    const uncovered = reg.getUncoveredTopics()
    expect(uncovered.length).toBe(2)
  })

  it('getUntaggedLessons returns lessons with no matching taxonomy', () => {
    const reg = new TaxonomyRegistry()
    reg.add(makeEntry({ id: 'tenses' }))
    reg.indexLesson('l1', ['tenses'])
    reg.indexLesson('l2', ['unknown'])
    reg.indexLesson('l3', [])

    const untagged = reg.getUntaggedLessons()
    expect(untagged).toContain('l2')
    expect(untagged).toContain('l3')
    expect(untagged).not.toContain('l1')
  })
})

describe('TaxonomyRegistry — empty state', () => {
  it('all operations work on empty registry', () => {
    const reg = new TaxonomyRegistry()
    expect(reg.getAll()).toEqual([])
    expect(reg.getRoots()).toEqual([])
    expect(reg.getChildren('any')).toEqual([])
    expect(reg.getParent('any')).toBeUndefined()
    expect(reg.getAncestors('any')).toEqual([])
    expect(reg.getDescendants('any')).toEqual([])
    expect(reg.resolveAlias('any')).toBeUndefined()
    expect(reg.search('any')).toEqual([])
    expect(reg.validate()).toEqual([])
    expect(reg.getTopicCoverage()).toEqual([])
    expect(reg.getUncoveredTopics()).toEqual([])
    expect(reg.getUntaggedLessons()).toEqual([])
    expect(reg.getLessonsForTopic('any')).toEqual([])
    expect(reg.getTopicsForLesson('any')).toEqual([])
  })
})
