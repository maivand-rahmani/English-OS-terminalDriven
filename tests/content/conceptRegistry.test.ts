import { describe, it, expect, beforeEach } from 'vitest'
import {
  ConceptRegistry,
  ConceptSchema,
  resetConceptRegistry,
  initConceptRegistry,
  getConceptRegistry,
  hasConceptRegistry,
} from '../../src/core/content/conceptRegistry.js'
import type { Concept } from '../../src/core/content/conceptRegistry.js'
import type { TaxonomyEntry } from '../../src/core/content/taxonomyRegistry.js'

// ── Helpers ──

function makeConcept(overrides?: Partial<Concept>): Concept {
  return {
    id: 'grammar-present-simple',
    name: 'Present Simple',
    taxonomy: 'grammar/verb-tense/present-simple',
    level: 'A2',
    prerequisites: [],
    reinforces: [],
    contrasts: [],
    difficulty: 2,
    ...overrides,
  }
}

// ── Schema ──

describe('ConceptSchema', () => {
  it('validates a valid concept', () => {
    const result = ConceptSchema.safeParse(makeConcept())
    expect(result.success).toBe(true)
  })

  it('rejects missing id', () => {
    const result = ConceptSchema.safeParse(makeConcept({ id: undefined as any }))
    expect(result.success).toBe(false)
  })

  it('rejects difficulty out of range (0)', () => {
    const result = ConceptSchema.safeParse(makeConcept({ difficulty: 0 }))
    expect(result.success).toBe(false)
  })

  it('rejects difficulty out of range (11)', () => {
    const result = ConceptSchema.safeParse(makeConcept({ difficulty: 11 }))
    expect(result.success).toBe(false)
  })

  it('rejects invalid CEFR level', () => {
    const result = ConceptSchema.safeParse(makeConcept({ level: 'Z9' as any }))
    expect(result.success).toBe(false)
  })

  it('accepts difficulty at boundaries (1, 10)', () => {
    expect(ConceptSchema.safeParse(makeConcept({ difficulty: 1 })).success).toBe(true)
    expect(ConceptSchema.safeParse(makeConcept({ difficulty: 10 })).success).toBe(true)
  })

  it('applies adaptive metadata defaults', () => {
    const parsed = ConceptSchema.parse(makeConcept())
    expect(parsed.primaryCompetencies).toEqual([])
    expect(parsed.commonErrors).toEqual([])
    expect(parsed.repairStrategies).toEqual([])
    expect(parsed.fossilizationRisk).toBe('low')
  })
})

// ── CRUD ──

describe('ConceptRegistry — CRUD', () => {
  it('add stores concept and get retrieves it', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept())
    const c = reg.get('grammar-present-simple')
    expect(c).toBeDefined()
    expect(c!.name).toBe('Present Simple')
  })

  it('add overwrites concept with same ID', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ name: 'First' }))
    reg.add(makeConcept({ name: 'Second' }))
    expect(reg.get('grammar-present-simple')!.name).toBe('Second')
  })

  it('get returns undefined for non-existent ID', () => {
    const reg = new ConceptRegistry()
    expect(reg.get('nonexistent')).toBeUndefined()
  })

  it('has returns correct boolean', () => {
    const reg = new ConceptRegistry()
    expect(reg.has('grammar-present-simple')).toBe(false)
    reg.add(makeConcept())
    expect(reg.has('grammar-present-simple')).toBe(true)
  })

  it('getAll returns all concepts', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b' }))
    reg.add(makeConcept({ id: 'c' }))
    expect(reg.getAll().length).toBe(3)
  })

  it('remove deletes concept and returns true', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept())
    expect(reg.remove('grammar-present-simple')).toBe(true)
    expect(reg.has('grammar-present-simple')).toBe(false)
  })

  it('remove returns false for non-existent concept', () => {
    const reg = new ConceptRegistry()
    expect(reg.remove('nonexistent')).toBe(false)
  })

  it('clear empties all concepts and indexes', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', level: 'A2' }))
    reg.add(makeConcept({ id: 'b', level: 'A2' }))
    reg.clear()
    expect(reg.getAll()).toEqual([])
    expect(reg.getByLevel('A2')).toEqual([])
  })
})

// ── Prerequisites ──

describe('ConceptRegistry — prerequisites', () => {
  it('getPrerequisites returns direct prerequisites', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    expect(reg.getPrerequisites('b')).toEqual(['a'])
  })

  it('getPrerequisites returns empty for no prereqs', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getPrerequisites('a')).toEqual([])
  })

  it('getPrerequisiteChain returns transitive closure', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    const chain = reg.getPrerequisiteChain('c')
    expect(chain).toContain('a')
    expect(chain).toContain('b')
    expect(chain.length).toBe(2)
  })

  it('getPrerequisiteChain returns empty for concept with no prereqs', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getPrerequisiteChain('a')).toEqual([])
  })

  it('getPrerequisiteChain handles diamond DAG without duplicates', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'root' }))
    reg.add(makeConcept({ id: 'mid1', prerequisites: ['root'] }))
    reg.add(makeConcept({ id: 'mid2', prerequisites: ['root'] }))
    reg.add(makeConcept({ id: 'leaf', prerequisites: ['mid1', 'mid2'] }))

    const chain = reg.getPrerequisiteChain('leaf')
    expect(chain).toContain('root')
    expect(chain).toContain('mid1')
    expect(chain).toContain('mid2')
    expect(chain.filter(c => c === 'root').length).toBe(1)
  })

  it('getDependents returns concepts that list this as prereq', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['a'] }))
    const deps = reg.getDependents('a')
    expect(deps).toContain('b')
    expect(deps).toContain('c')
    expect(deps.length).toBe(2)
  })

  it('getDependents returns empty when no one depends', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getDependents('a')).toEqual([])
  })

  it('isMet returns true when all prereqs completed', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    expect(reg.isMet('b', new Set(['a']))).toBe(true)
  })

  it('isMet returns false when prereq not completed', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    expect(reg.isMet('b', new Set([]))).toBe(false)
  })

  it('isMet returns true when no prereqs', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.isMet('a', new Set([]))).toBe(true)
  })
})

// ── Reinforcement ──

describe('ConceptRegistry — reinforcement', () => {
  it('getReinforcements returns direct reinforces', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b' }))
    reg.add(makeConcept({ id: 'c', reinforces: ['a', 'b'] }))
    const r = reg.getReinforcements('c')
    expect(r).toContain('a')
    expect(r).toContain('b')
    expect(r.length).toBe(2)
  })

  it('getReinforcements returns empty for no reinforces', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getReinforcements('a')).toEqual([])
  })

  it('getReinforcedBy returns concepts that reinforce this one', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', reinforces: ['a'] }))
    expect(reg.getReinforcedBy('a')).toEqual(['b'])
  })

  it('getReinforcedBy returns empty for unreinforced concept', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getReinforcedBy('a')).toEqual([])
  })
})

// ── Contrasts ──

describe('ConceptRegistry — contrasts', () => {
  it('getContrasts returns direct contrasts', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', contrasts: ['a'] }))
    expect(reg.getContrasts('b')).toEqual(['a'])
  })

  it('getContrasts returns empty for no contrasts', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getContrasts('a')).toEqual([])
  })

  it('getContrastedBy returns concepts that contrast this one', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', contrasts: ['a'] }))
    reg.add(makeConcept({ id: 'c', contrasts: ['a'] }))
    const deps = reg.getContrastedBy('a')
    expect(deps).toContain('b')
    expect(deps).toContain('c')
    expect(deps.length).toBe(2)
  })

  it('getContrastedBy returns empty when no contrasts', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getContrastedBy('a')).toEqual([])
  })
})

// ── Graph traversal ──

describe('ConceptRegistry — graph traversal', () => {
  it('traverseBFS forward follows prerequisite edges', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    // "forward" from b follows edge b→a to find a (b's prereq)
    const result = reg.traverseBFS('b', 'forward')
    expect(result).toContain('a')
  })

  it('traverseBFS backward finds dependents', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    // "backward" from a follows reverse edges to find b, c
    const result = reg.traverseBFS('a', 'backward')
    expect(result).toContain('b')
    expect(result).toContain('c')
  })

  it('traverseBFS does not include start node in result', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    const result = reg.traverseBFS('a', 'backward')
    expect(result).not.toContain('a')
  })

  it('traverseDFS forward follows prerequisite edges', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    // forward from c follows edges c→b→a
    const result = reg.traverseDFS('c', 'forward')
    expect(result).toContain('a')
    expect(result).toContain('b')
  })

  it('traverseDFS backward finds dependents', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    const result = reg.traverseDFS('a', 'backward')
    expect(result).toContain('b')
  })

  it('traverseBFS handles cycles without infinite loop', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', prerequisites: ['c'] }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    const result = reg.traverseBFS('a', 'forward')
    expect(Array.isArray(result)).toBe(true)
  })

  it('traverseDFS handles cycles without infinite loop', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', prerequisites: ['c'] }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    const result = reg.traverseDFS('a', 'forward')
    expect(Array.isArray(result)).toBe(true)
  })

  it('getRelatedConcepts returns all edge-connected concepts', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', reinforces: ['a'] }))
    reg.add(makeConcept({ id: 'd', contrasts: ['a'] }))
    const related = reg.getRelatedConcepts('a')
    expect(related).toContain('b') // dependent
    expect(related).toContain('c') // reinforces
    expect(related).toContain('d') // contrasts
  })

  it('getRelatedConcepts returns empty for isolated concept', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getRelatedConcepts('a')).toEqual([])
  })
})

// ── Topological sort ──

describe('ConceptRegistry — topological ordering', () => {
  it('topologicalSort returns linear chain in order', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    const { order, impossible } = reg.topologicalSort()
    expect(order.indexOf('a')).toBeLessThan(order.indexOf('b'))
    expect(order.indexOf('b')).toBeLessThan(order.indexOf('c'))
    expect(impossible).toEqual([])
  })

  it('topologicalSort handles diamond DAG', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'root' }))
    reg.add(makeConcept({ id: 'mid1', prerequisites: ['root'] }))
    reg.add(makeConcept({ id: 'mid2', prerequisites: ['root'] }))
    reg.add(makeConcept({ id: 'leaf', prerequisites: ['mid1', 'mid2'] }))
    const { order, impossible } = reg.topologicalSort()
    expect(order.indexOf('root')).toBeLessThan(order.indexOf('mid1'))
    expect(order.indexOf('root')).toBeLessThan(order.indexOf('mid2'))
    expect(order.indexOf('mid1')).toBeLessThan(order.indexOf('leaf'))
    expect(order.indexOf('mid2')).toBeLessThan(order.indexOf('leaf'))
    expect(impossible).toEqual([])
  })

  it('topologicalSort detects cycles and returns them as impossible', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', prerequisites: ['b'] }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    const { order, impossible } = reg.topologicalSort()
    expect(impossible.length).toBeGreaterThanOrEqual(1)
    expect(order.length + impossible.length).toBe(2)
  })

  it('topologicalSort handles empty registry', () => {
    const reg = new ConceptRegistry()
    const { order, impossible } = reg.topologicalSort()
    expect(order).toEqual([])
    expect(impossible).toEqual([])
  })

  it('topologicalSort handles no dependencies', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b' }))
    const { order, impossible } = reg.topologicalSort()
    expect(order).toContain('a')
    expect(order).toContain('b')
    expect(impossible).toEqual([])
  })

  it('getReadyConcepts returns concepts with satisfied prereqs', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', prerequisites: ['b'] }))
    const ready = reg.getReadyConcepts(new Set(['a']))
    expect(ready).toContain('a')
    expect(ready).toContain('b')
    expect(ready).not.toContain('c')
  })

  it('getReadyConcepts returns all when nothing completed (no prereqs)', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b' }))
    const ready = reg.getReadyConcepts(new Set())
    expect(ready).toContain('a')
    expect(ready).toContain('b')
  })
})

// ── Lookup ──

describe('ConceptRegistry — lookup APIs', () => {
  it('getByLevel returns concepts at that level', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', level: 'A2' }))
    reg.add(makeConcept({ id: 'b', level: 'B1' }))
    reg.add(makeConcept({ id: 'c', level: 'A2' }))
    const a2 = reg.getByLevel('A2')
    expect(a2.length).toBe(2)
    expect(a2.map(c => c.id).sort()).toEqual(['a', 'c'])
  })

  it('getByLevel returns empty array for level with no concepts', () => {
    const reg = new ConceptRegistry()
    expect(reg.getByLevel('C2')).toEqual([])
  })

  it('getByTaxonomy returns concepts with that taxonomy', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', taxonomy: 'grammar/tenses' }))
    reg.add(makeConcept({ id: 'b', taxonomy: 'vocabulary/work' }))
    reg.add(makeConcept({ id: 'c', taxonomy: 'grammar/tenses' }))
    const result = reg.getByTaxonomy('grammar/tenses')
    expect(result.length).toBe(2)
    expect(result.map(c => c.id).sort()).toEqual(['a', 'c'])
  })

  it('getByTaxonomy returns empty for unknown taxonomy', () => {
    const reg = new ConceptRegistry()
    expect(reg.getByTaxonomy('nonexistent')).toEqual([])
  })

  it('search finds concepts by name substring', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', name: 'Present Simple' }))
    reg.add(makeConcept({ id: 'b', name: 'Past Simple' }))
    const result = reg.search('Present')
    expect(result.length).toBe(1)
    expect(result[0].id).toBe('a')
  })

  it('search finds concepts by ID substring', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'grammar-present-simple', name: 'Present Simple' }))
    reg.add(makeConcept({ id: 'grammar-past-simple', name: 'Past Simple' }))
    const result = reg.search('present')
    expect(result.length).toBeGreaterThanOrEqual(1)
  })

  it('search is case-insensitive', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', name: 'Present Simple' }))
    expect(reg.search('present').length).toBe(1)
    expect(reg.search('PRESENT').length).toBe(1)
  })

  it('search returns empty for no match', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', name: 'Present Simple' }))
    expect(reg.search('nonexistent')).toEqual([])
  })

  it('getRootConcepts returns concepts with no prerequisites', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c' }))
    const roots = reg.getRootConcepts()
    expect(roots.length).toBe(2)
    expect(roots.map(r => r.id).sort()).toEqual(['a', 'c'])
  })

  it('getRootConcepts returns all for concepts with no prereqs', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b' }))
    expect(reg.getRootConcepts().length).toBe(2)
  })

  it('getRootConcepts returns empty for empty registry', () => {
    const reg = new ConceptRegistry()
    expect(reg.getRootConcepts()).toEqual([])
  })
})

// ── Validation ──

describe('ConceptRegistry — validation', () => {
  it('validate catches missing prerequisite edges', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', prerequisites: ['nonexistent'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('nonexistent'))).toBe(true)
  })

  it('validate catches missing reinforce edges', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', reinforces: ['nonexistent'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('nonexistent'))).toBe(true)
  })

  it('validate catches missing contrast edges', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', contrasts: ['nonexistent'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('nonexistent'))).toBe(true)
  })

  it('validate catches self-referencing prerequisite', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', prerequisites: ['a'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('itself'))).toBe(true)
  })

  it('validate catches self-referencing reinforce', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', reinforces: ['a'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('itself'))).toBe(true)
  })

  it('validate catches self-referencing contrast', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', contrasts: ['a'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('itself'))).toBe(true)
  })

  it('validate detects prerequisite cycles', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', prerequisites: ['b'] }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.toLowerCase().includes('circular'))).toBe(true)
  })

  it('validate warns when taxonomy reference does not exist', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', taxonomy: 'nonexistent/taxonomy' }))
    const mockTaxRegistry = {
      resolveAlias: () => undefined,
      has: () => false,
    } as any
    const issues = reg.validate(mockTaxRegistry)
    expect(issues.some(i => i.message.includes('nonexistent/taxonomy'))).toBe(true)
  })

  it('validate passes when taxonomy reference exists', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a', taxonomy: 'grammar/tenses' }))
    const mockTaxRegistry = {
      resolveAlias: () => 'grammar/tenses',
      has: () => true,
    } as any
    const issues = reg.validate(mockTaxRegistry)
    expect(issues.filter(i => i.message.includes('taxonomy')).length).toBeGreaterThanOrEqual(0)
    expect(issues.some(i => i.message.includes('taxonomy'))).toBe(false)
  })

  it('validate warns when concept both reinforces and contrasts same target', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b' }))
    reg.add(makeConcept({ id: 'c', reinforces: ['a'], contrasts: ['a'] }))
    const issues = reg.validate()
    expect(issues.some(i => i.message.includes('reinforces') && i.message.includes('contrasts'))).toBe(true)
  })

  it('validate returns no issues for valid graph', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', reinforces: ['a'], contrasts: ['b'] }))
    const issues = reg.validate()
    expect(issues.filter(i => i.type === 'error')).toEqual([])
  })

  it('validate returns empty array for empty registry', () => {
    const reg = new ConceptRegistry()
    expect(reg.validate()).toEqual([])
  })
})

// ── Empty state ──

describe('ConceptRegistry — empty state', () => {
  it('all operations work on empty registry', () => {
    const reg = new ConceptRegistry()
    expect(reg.getAll()).toEqual([])
    expect(reg.get('any')).toBeUndefined()
    expect(reg.has('any')).toBe(false)
    expect(reg.remove('any')).toBe(false)
    expect(reg.getPrerequisites('any')).toEqual([])
    expect(reg.getPrerequisiteChain('any')).toEqual([])
    expect(reg.getDependents('any')).toEqual([])
    expect(reg.isMet('any', new Set())).toBe(true)
    expect(reg.getReinforcements('any')).toEqual([])
    expect(reg.getReinforcedBy('any')).toEqual([])
    expect(reg.getContrasts('any')).toEqual([])
    expect(reg.getContrastedBy('any')).toEqual([])
    expect(reg.traverseBFS('any')).toEqual([])
    expect(reg.traverseDFS('any')).toEqual([])
    expect(reg.getRelatedConcepts('any')).toEqual([])
    const { order, impossible } = reg.topologicalSort()
    expect(order).toEqual([])
    expect(impossible).toEqual([])
    expect(reg.getReadyConcepts(new Set())).toEqual([])
    expect(reg.getByLevel('A2')).toEqual([])
    expect(reg.getByTaxonomy('any')).toEqual([])
    expect(reg.search('any')).toEqual([])
    expect(reg.getRootConcepts()).toEqual([])
    expect(reg.validate()).toEqual([])
  })
})

// ── Module singleton ──

describe('ConceptRegistry — module singleton', () => {
  beforeEach(() => {
    resetConceptRegistry()
  })

  it('initConceptRegistry creates a new instance', () => {
    const reg = initConceptRegistry()
    expect(reg).toBeInstanceOf(ConceptRegistry)
  })

  it('getConceptRegistry returns the same instance after init', () => {
    const reg1 = initConceptRegistry()
    const reg2 = getConceptRegistry()
    expect(reg1).toBe(reg2)
  })

  it('getConceptRegistry throws before init', () => {
    expect(() => getConceptRegistry()).toThrow('not initialized')
  })

  it('hasConceptRegistry returns true after init', () => {
    expect(hasConceptRegistry()).toBe(false)
    initConceptRegistry()
    expect(hasConceptRegistry()).toBe(true)
  })

  it('initConceptRegistry seeds canonical concept data', () => {
    const reg = initConceptRegistry()
    expect(reg.has('a2-present-simple')).toBe(true)
    expect(reg.has('c2-rhetorical-devices')).toBe(true)
    expect(reg.getAll().length).toBeGreaterThan(40)
  })

  it('resetConceptRegistry clears the singleton', () => {
    initConceptRegistry()
    expect(hasConceptRegistry()).toBe(true)
    resetConceptRegistry()
    expect(hasConceptRegistry()).toBe(false)
  })
})

// ── Edge index consistency ──

describe('ConceptRegistry — edge index consistency', () => {
  it('remove cleans reverse indexes', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))
    reg.add(makeConcept({ id: 'c', reinforces: ['a'] }))
    reg.add(makeConcept({ id: 'd', contrasts: ['a'] }))

    reg.remove('a')

    expect(reg.getDependents('a')).toEqual([])
    expect(reg.getReinforcedBy('a')).toEqual([])
    expect(reg.getContrastedBy('a')).toEqual([])
    expect(reg.getPrerequisites('b')).toEqual([]) // edge cleaned since 'a' removed
    expect(reg.getReinforcements('c')).toEqual([])
    expect(reg.getContrasts('d')).toEqual([])
  })

  it('update preserves reverse index accuracy', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['a'] }))

    reg.add(makeConcept({ id: 'c' }))
    reg.add(makeConcept({ id: 'b', prerequisites: ['c'] }))

    expect(reg.getDependents('a')).toEqual([])
    expect(reg.getDependents('c')).toEqual(['b'])
    expect(reg.getPrerequisites('b')).toEqual(['c'])
  })

  it('add with no edges does not create empty index entries', () => {
    const reg = new ConceptRegistry()
    reg.add(makeConcept({ id: 'a' }))
    expect(reg.getPrerequisites('a')).toEqual([])
    expect(reg.getReinforcements('a')).toEqual([])
    expect(reg.getContrasts('a')).toEqual([])
  })
})
