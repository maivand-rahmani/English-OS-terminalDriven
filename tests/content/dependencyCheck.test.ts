import { describe, it, expect } from 'vitest'
import {
  buildGraph,
  detectCycles,
  detectCrossPackDeps,
  detectMissingPrereqs,
  detectMissingConcepts,
  checkDependencies,
  dependencyIssues,
} from '../../src/core/content/dependencyCheck.js'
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
    prerequisites: [],
    explanation: { english: 'Test explanation' },
    examples: [],
    checklist: [],
    exercises: [],
    packId: 'test-pack',
    ...overrides,
  }
}

describe('buildGraph', () => {
  it('builds adjacency list from lesson prerequisites', () => {
    const lessons = [
      makeLesson('A'),
      makeLesson('B', { prerequisites: ['A'] }),
      makeLesson('C', { prerequisites: ['B'] }),
    ]

    const graph = buildGraph(lessons)
    expect(graph.edges.size).toBe(3)
    expect(graph.edges.get('A')).toEqual([])
    expect(graph.edges.get('B')).toEqual(['A'])
    expect(graph.edges.get('C')).toEqual(['B'])
  })

  it('maps nodes to their pack IDs', () => {
    const lessons = [
      makeLesson('A', { packId: 'pack1' }),
      makeLesson('B', { packId: 'pack2', prerequisites: ['A'] }),
    ]

    const graph = buildGraph(lessons)
    expect(graph.nodePacks.get('A')).toBe('pack1')
    expect(graph.nodePacks.get('B')).toBe('pack2')
  })

  it('handles empty lesson list', () => {
    const graph = buildGraph([])
    expect(graph.edges.size).toBe(0)
    expect(graph.nodePacks.size).toBe(0)
  })
})

describe('detectCycles', () => {
  it('returns no cycles for a simple linear chain', () => {
    const lessons = [
      makeLesson('A'),
      makeLesson('B', { prerequisites: ['A'] }),
      makeLesson('C', { prerequisites: ['B'] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles).toEqual([])
  })

  it('returns no cycles for a valid DAG with branching', () => {
    const lessons = [
      makeLesson('A'),
      makeLesson('B', { prerequisites: ['A'] }),
      makeLesson('C', { prerequisites: ['A'] }),
      makeLesson('D', { prerequisites: ['B', 'C'] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles).toEqual([])
  })

  it('finds a direct cycle A→B→A', () => {
    const lessons = [
      makeLesson('A', { prerequisites: ['B'] }),
      makeLesson('B', { prerequisites: ['A'] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles.length).toBeGreaterThanOrEqual(1)
    expect(cycles.some(c => c.lessonIds.includes('A') && c.lessonIds.includes('B'))).toBe(true)
  })

  it('finds an indirect cycle A→B→C→A', () => {
    const lessons = [
      makeLesson('A', { prerequisites: ['C'] }),
      makeLesson('B', { prerequisites: ['A'] }),
      makeLesson('C', { prerequisites: ['B'] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles.length).toBeGreaterThanOrEqual(1)
  })

  it('finds a self-loop A→A', () => {
    const lessons = [
      makeLesson('A', { prerequisites: ['A'] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles.length).toBeGreaterThanOrEqual(1)
    expect(cycles[0].lessonIds).toContain('A')
  })

  it('finds multiple disconnected cycles', () => {
    const lessons = [
      makeLesson('A', { prerequisites: ['B'] }),
      makeLesson('B', { prerequisites: ['A'] }),
      makeLesson('X', { prerequisites: ['Y'] }),
      makeLesson('Y', { prerequisites: ['X'] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles.length).toBeGreaterThanOrEqual(2)
  })

  it('returns no cycles for lessons with no prerequisites', () => {
    const lessons = [
      makeLesson('A', { prerequisites: [] }),
      makeLesson('B', { prerequisites: [] }),
    ]
    const graph = buildGraph(lessons)
    const cycles = detectCycles(graph)
    expect(cycles).toEqual([])
  })
})

describe('detectCrossPackDeps', () => {
  it('flags prerequisites that live in a different pack', () => {
    const lessons = [
      makeLesson('A', { packId: 'pack1' }),
      makeLesson('B', { packId: 'pack2', prerequisites: ['A'] }),
    ]
    const graph = buildGraph(lessons)
    const cross = detectCrossPackDeps(graph)
    expect(cross.length).toBe(1)
    expect(cross[0].lessonId).toBe('B')
    expect(cross[0].lessonPack).toBe('pack2')
    expect(cross[0].prereqId).toBe('A')
    expect(cross[0].prereqPack).toBe('pack1')
  })

  it('does not flag prerequisites in the same pack', () => {
    const lessons = [
      makeLesson('A', { packId: 'pack1' }),
      makeLesson('B', { packId: 'pack1', prerequisites: ['A'] }),
    ]
    const graph = buildGraph(lessons)
    const cross = detectCrossPackDeps(graph)
    expect(cross).toEqual([])
  })

  it('handles prerequisites that dont exist in any pack', () => {
    const lessons = [
      makeLesson('A', { packId: 'pack1', prerequisites: ['NONEXISTENT'] }),
    ]
    const graph = buildGraph(lessons)
    const cross = detectCrossPackDeps(graph)
    expect(cross).toEqual([])
  })
})

describe('detectMissingPrereqs', () => {
  it('flags prerequisites not found in any lesson', () => {
    const lessons = [
      makeLesson('A', { prerequisites: ['B'] }),
    ]
    const graph = buildGraph(lessons)
    const missing = detectMissingPrereqs(graph)
    expect(missing.length).toBe(1)
    expect(missing[0].lessonId).toBe('A')
    expect(missing[0].prereqId).toBe('B')
  })

  it('does not flag prerequisites that exist', () => {
    const lessons = [
      makeLesson('A'),
      makeLesson('B', { prerequisites: ['A'] }),
    ]
    const graph = buildGraph(lessons)
    const missing = detectMissingPrereqs(graph)
    expect(missing).toEqual([])
  })

  it('returns empty for no prerequisites at all', () => {
    const lessons = [
      makeLesson('A'),
      makeLesson('B'),
    ]
    const graph = buildGraph(lessons)
    const missing = detectMissingPrereqs(graph)
    expect(missing).toEqual([])
  })
})

describe('detectMissingConcepts', () => {
  it('returns empty when no concept registry provided', () => {
    const lessons = [
      makeLesson('A', { tags: ['grammar-tenses'] }),
    ]
    const graph = buildGraph(lessons)
    const missing = detectMissingConcepts(graph)
    expect(missing).toEqual([])
  })

  it('returns warnings when concept IDs are missing from registry', () => {
    const lessons = [
      makeLesson('A', { tags: ['grammar-tenses'] }),
    ]
    const graph = buildGraph(lessons)
    const reg = new ConceptRegistry()
    reg.add({ id: 'grammar-verbs', name: 'Grammar Verbs', taxonomy: 'grammar/verbs', level: 'A2', prerequisites: [], reinforces: [], contrasts: [], difficulty: 2 })
    const missing = detectMissingConcepts(graph, reg)
    expect(missing.length).toBe(1)
    expect(missing[0].conceptId).toBe('grammar-tenses')
  })

  it('does not flag concepts that are in the registry', () => {
    const lessons = [
      makeLesson('A', { tags: ['grammar-tenses'] }),
    ]
    const graph = buildGraph(lessons)
    const reg = new ConceptRegistry()
    reg.add({ id: 'grammar-tenses', name: 'Grammar Tenses', taxonomy: 'grammar/tenses', level: 'A2', prerequisites: [], reinforces: [], contrasts: [], difficulty: 2 })
    const missing = detectMissingConcepts(graph, reg)
    expect(missing).toEqual([])
  })
})

describe('checkDependencies', () => {
  it('returns empty report for clean dependency graph', () => {
    const lessons = [
      makeLesson('A'),
      makeLesson('B', { prerequisites: ['A'] }),
    ]
    const report = checkDependencies(lessons)
    expect(report.cycles).toEqual([])
    expect(report.crossPackDeps).toEqual([])
    expect(report.missingPrereqs).toEqual([])
    expect(report.missingConcepts).toEqual([])
  })

  it('detects cycles, cross-pack, and missing prereqs in one pass', () => {
    const lessons = [
      makeLesson('A', { packId: 'p1', prerequisites: ['B'] }),
      makeLesson('B', { packId: 'p2', prerequisites: ['C'] }),
      makeLesson('C', { packId: 'p1', prerequisites: ['A'] }),
      makeLesson('D', { packId: 'p1', prerequisites: ['NONEXISTENT'] }),
    ]
    const report = checkDependencies(lessons)
    expect(report.cycles.length).toBeGreaterThanOrEqual(1)
    expect(report.crossPackDeps.length).toBeGreaterThanOrEqual(1)
    expect(report.missingPrereqs.length).toBeGreaterThanOrEqual(1)
  })

  it('handles empty lesson list', () => {
    const report = checkDependencies([])
    expect(report.cycles).toEqual([])
    expect(report.crossPackDeps).toEqual([])
    expect(report.missingPrereqs).toEqual([])
    expect(report.missingConcepts).toEqual([])
  })

  it('accepts concept registry for missing concept detection', () => {
    const lessons = [
      makeLesson('A', { tags: ['known-tag', 'unknown-tag'] }),
    ]
    const reg = new ConceptRegistry()
    reg.add({ id: 'known-tag', name: 'Known', taxonomy: 'test', level: 'A2', prerequisites: [], reinforces: [], contrasts: [], difficulty: 2 })
    const report = checkDependencies(lessons, reg)
    expect(report.missingConcepts.length).toBe(1)
    expect(report.missingConcepts[0].conceptId).toBe('unknown-tag')
  })
})

describe('dependencyIssues', () => {
  it('classifies cycles as errors', () => {
    const report = {
      cycles: [{ path: ['A', 'B', 'A'], lessonIds: ['A', 'B'] }],
      crossPackDeps: [],
      missingPrereqs: [],
      missingConcepts: [],
    }
    const issues = dependencyIssues(report)
    const errors = issues.filter(i => i.type === 'error')
    expect(errors.length).toBe(1)
    expect(errors[0].message).toContain('A')
    expect(errors[0].message).toContain('B')
  })

  it('classifies cross-pack deps as warnings', () => {
    const report = {
      cycles: [],
      crossPackDeps: [{ lessonId: 'B', lessonPack: 'p2', prereqId: 'A', prereqPack: 'p1' }],
      missingPrereqs: [],
      missingConcepts: [],
    }
    const issues = dependencyIssues(report)
    const warnings = issues.filter(i => i.type === 'warning')
    expect(warnings.length).toBe(1)
    expect(warnings[0].message).toContain('p1')
  })

  it('classifies missing prereqs as warnings', () => {
    const report = {
      cycles: [],
      crossPackDeps: [],
      missingPrereqs: [{ lessonId: 'A', packId: 'p1', prereqId: 'B' }],
      missingConcepts: [],
    }
    const issues = dependencyIssues(report)
    const warnings = issues.filter(i => i.type === 'warning')
    expect(warnings.length).toBe(1)
  })

  it('classifies missing concepts as warnings', () => {
    const report = {
      cycles: [],
      crossPackDeps: [],
      missingPrereqs: [],
      missingConcepts: [{ lessonId: 'A', packId: 'p1', conceptId: 'tense' }],
    }
    const issues = dependencyIssues(report)
    const warnings = issues.filter(i => i.type === 'warning')
    expect(warnings.length).toBe(1)
  })

  it('returns empty for clean report', () => {
    const report = {
      cycles: [],
      crossPackDeps: [],
      missingPrereqs: [],
      missingConcepts: [],
    }
    const issues = dependencyIssues(report)
    expect(issues).toEqual([])
  })

  it('correctly merges multiple issue types', () => {
    const report = {
      cycles: [{ path: ['A', 'B', 'A'], lessonIds: ['A', 'B'] }],
      crossPackDeps: [{ lessonId: 'B', lessonPack: 'p2', prereqId: 'A', prereqPack: 'p1' }],
      missingPrereqs: [{ lessonId: 'X', packId: 'p1', prereqId: 'Y' }],
      missingConcepts: [{ lessonId: 'A', packId: 'p1', conceptId: 'tense' }],
    }
    const issues = dependencyIssues(report)
    expect(issues.length).toBe(4)
    expect(issues.filter(i => i.type === 'error').length).toBe(1)
    expect(issues.filter(i => i.type === 'warning').length).toBe(3)
  })
})
