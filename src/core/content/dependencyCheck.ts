import type { Lesson } from './schemas.js'
import type { IntegrityIssue } from './registry.js'
import type { ConceptRegistry } from './conceptRegistry.js'

// ── Types ──

export interface DependencyGraph {
  edges: Map<string, string[]>
  nodePacks: Map<string, string>
  nodeTags: Map<string, string[]>
  nodeConcepts: Map<string, string[]>
}

export interface CycleInfo {
  path: string[]
  lessonIds: string[]
}

export interface CrossPackDep {
  lessonId: string
  lessonPack: string
  prereqId: string
  prereqPack: string
}

export interface MissingPrereq {
  lessonId: string
  packId: string
  prereqId: string
}

export interface MissingConcept {
  lessonId: string
  packId: string
  conceptId: string
}

export interface DependencyReport {
  cycles: CycleInfo[]
  crossPackDeps: CrossPackDep[]
  missingPrereqs: MissingPrereq[]
  missingConcepts: MissingConcept[]
}

// ── Graph building ──

export function buildGraph(lessons: Array<Lesson & { packId: string }>): DependencyGraph {
  const edges = new Map<string, string[]>()
  const nodePacks = new Map<string, string>()
  const nodeTags = new Map<string, string[]>()
  const nodeConcepts = new Map<string, string[]>()

  for (const lesson of lessons) {
    edges.set(lesson.id, [...lesson.prerequisites])
    nodePacks.set(lesson.id, lesson.packId)
    nodeTags.set(lesson.id, [...lesson.tags])
    nodeConcepts.set(lesson.id, [...(lesson.concepts ?? [])])
  }

  return { edges, nodePacks, nodeTags, nodeConcepts }
}

// ── Cycle detection (3-color DFS) ──

const enum Color {
  White = 0,
  Gray = 1,
  Black = 2,
}

export function detectCycles(graph: DependencyGraph): CycleInfo[] {
  const color = new Map<string, Color>()
  const parent = new Map<string, string | null>()
  const cycles: CycleInfo[] = []
  const seenCycles = new Set<string>()

  for (const node of graph.edges.keys()) {
    color.set(node, Color.White)
    parent.set(node, null)
  }

  function dfs(node: string): void {
    color.set(node, Color.Gray)

    const neighbors = graph.edges.get(node) ?? []
    for (const neighbor of neighbors) {
      const neighborColor = color.get(neighbor)

      if (neighborColor === Color.Gray) {
        // Found a cycle — backtrack through parent chain
        const path: string[] = [neighbor, node]
        let current: string | null = node
        while (current !== null && current !== neighbor) {
          current = parent.get(current) ?? null
          if (current !== null && current !== neighbor) {
            path.push(current)
          }
        }
        path.reverse()

        // Deduplicate by sorting the unique lesson IDs
        const key = [...new Set(path)].sort().join(',')
        if (!seenCycles.has(key)) {
          seenCycles.add(key)
          cycles.push({
            path,
            lessonIds: [...new Set(path)],
          })
        }
      } else if (neighborColor === Color.White) {
        parent.set(neighbor, node)
        dfs(neighbor)
      }
    }

    color.set(node, Color.Black)
  }

  for (const node of graph.edges.keys()) {
    if (color.get(node) === Color.White) {
      dfs(node)
    }
  }

  return cycles
}

// ── Cross-pack dependency detection ──

export function detectCrossPackDeps(graph: DependencyGraph): CrossPackDep[] {
  const cross: CrossPackDep[] = []

  for (const [lessonId, prereqs] of graph.edges) {
    const lessonPack = graph.nodePacks.get(lessonId)
    if (!lessonPack) continue

    for (const prereqId of prereqs) {
      const prereqPack = graph.nodePacks.get(prereqId)
      if (!prereqPack) continue // missing prereq — handled by detectMissingPrereqs
      if (prereqPack !== lessonPack) {
        cross.push({ lessonId, lessonPack, prereqId, prereqPack })
      }
    }
  }

  return cross
}

// ── Missing prerequisite detection ──

export function detectMissingPrereqs(graph: DependencyGraph): MissingPrereq[] {
  const missing: MissingPrereq[] = []

  for (const [lessonId, prereqs] of graph.edges) {
    for (const prereqId of prereqs) {
      if (!graph.edges.has(prereqId)) {
        missing.push({
          lessonId,
          packId: graph.nodePacks.get(lessonId) ?? 'unknown',
          prereqId,
        })
      }
    }
  }

  return missing
}

// ── Missing concept detection ──

export function detectMissingConcepts(
  graph: DependencyGraph,
  conceptRegistry?: ConceptRegistry,
): MissingConcept[] {
  const missing: MissingConcept[] = []

  if (!conceptRegistry || conceptRegistry.getAll().length === 0) return missing

  const knownConceptIds = new Set(conceptRegistry.getAll().map(c => c.id))

  // Check lesson.concepts field
  for (const [lessonId, conceptIds] of graph.nodeConcepts) {
    for (const conceptId of conceptIds) {
      if (!knownConceptIds.has(conceptId)) {
        missing.push({
          lessonId,
          packId: graph.nodePacks.get(lessonId) ?? 'unknown',
          conceptId,
        })
      }
    }
  }

  // Check lesson.tags field (legacy support)
  for (const [lessonId, tags] of graph.nodeTags) {
    for (const tag of tags) {
      if (!knownConceptIds.has(tag)) {
        missing.push({
          lessonId,
          packId: graph.nodePacks.get(lessonId) ?? 'unknown',
          conceptId: tag,
        })
      }
    }
  }

  return missing
}

// ── Full check ──

export function checkDependencies(
  lessons: Array<Lesson & { packId: string }>,
  conceptRegistry?: ConceptRegistry,
): DependencyReport {
  const graph = buildGraph(lessons)

  return {
    cycles: detectCycles(graph),
    crossPackDeps: detectCrossPackDeps(graph),
    missingPrereqs: detectMissingPrereqs(graph),
    missingConcepts: detectMissingConcepts(graph, conceptRegistry),
  }
}

// ── Convert to IntegrityIssue[] ──

export function dependencyIssues(report: DependencyReport): IntegrityIssue[] {
  const issues: IntegrityIssue[] = []

  for (const cycle of report.cycles) {
    issues.push({
      type: 'error',
      message: `Circular dependency detected: ${cycle.path.join(' → ')}`,
    })
  }

  for (const dep of report.crossPackDeps) {
    issues.push({
      type: 'warning',
      message: `Lesson "${dep.lessonId}" (pack: "${dep.lessonPack}") depends on "${dep.prereqId}" from a different pack ("${dep.prereqPack}")`,
    })
  }

  for (const prereq of report.missingPrereqs) {
    issues.push({
      type: 'warning',
      message: `Lesson "${prereq.lessonId}" (pack: "${prereq.packId}") has prerequisite "${prereq.prereqId}" which is not found in any installed pack`,
    })
  }

  for (const concept of report.missingConcepts) {
    issues.push({
      type: 'warning',
      message: `Lesson "${concept.lessonId}" (pack: "${concept.packId}") references concept "${concept.conceptId}" which is not in the concept registry`,
    })
  }

  return issues
}
