import { z } from 'zod'
import { CefrLevelSchema } from '../schemas/common.js'
import type { CefrLevel } from '../schemas/common.js'
import type { IntegrityIssue } from './registry.js'
import type { TaxonomyRegistry } from './taxonomyRegistry.js'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// ── Schema ──

export const ConceptSchema = z.object({
  id: z.string(),
  name: z.string(),
  taxonomy: z.string(),
  level: CefrLevelSchema,
  prerequisites: z.array(z.string()),
  reinforces: z.array(z.string()),
  contrasts: z.array(z.string()),
  difficulty: z.number().int().min(1).max(10),
  primaryCompetencies: z.array(z.string()).default([]),
  commonErrors: z.array(z.string()).default([]),
  confusableWith: z.array(z.string()).default([]),
  transferRisk: z.array(z.string()).default([]),
  repairStrategies: z.array(z.string()).default([]),
  fossilizationRisk: z.enum(['low', 'medium', 'high']).default('low'),
})

export type Concept = z.infer<typeof ConceptSchema>

// ── Topological sort result ──

export interface TopoSortResult {
  order: string[]
  impossible: string[]
}

// ── ConceptRegistry ──

export class ConceptRegistry {
  // Primary storage
  private _conceptsById = new Map<string, Concept>()

  // Indexes
  private _conceptsByTaxonomy = new Map<string, Set<string>>()
  private _conceptsByLevel = new Map<CefrLevel, Set<string>>()

  // Edge indexes (forward = concept → its edges)
  private _prereqIndex = new Map<string, Set<string>>()
  private _reinforceIndex = new Map<string, Set<string>>()
  private _contrastIndex = new Map<string, Set<string>>()

  // Edge reverse indexes (reverse = which concepts point TO this one)
  private _prereqReverse = new Map<string, Set<string>>()
  private _reinforceReverse = new Map<string, Set<string>>()
  private _contrastReverse = new Map<string, Set<string>>()

  // ── CRUD ──

  add(concept: Concept): void {
    const existing = this._conceptsById.get(concept.id)
    if (existing) {
      this._removeIndexes(existing)
    }

    this._conceptsById.set(concept.id, concept)
    this._addIndexes(concept)
  }

  get(id: string): Concept | undefined {
    return this._conceptsById.get(id)
  }

  has(id: string): boolean {
    return this._conceptsById.has(id)
  }

  getAll(): Concept[] {
    return Array.from(this._conceptsById.values())
  }

  remove(id: string): boolean {
    const concept = this._conceptsById.get(id)
    if (!concept) return false

    this._removeIndexes(concept)
    this._conceptsById.delete(id)
    return true
  }

  clear(): void {
    this._conceptsById.clear()
    this._conceptsByTaxonomy.clear()
    this._conceptsByLevel.clear()
    this._prereqIndex.clear()
    this._prereqReverse.clear()
    this._reinforceIndex.clear()
    this._reinforceReverse.clear()
    this._contrastIndex.clear()
    this._contrastReverse.clear()
  }

  getPrerequisites(id: string): string[] {
    return Array.from(this._prereqIndex.get(id) ?? [])
  }

  /**
   * Returns the transitive closure of prerequisites (all ancestors).
   * Uses iterative DFS with cycle protection.
   */
  getPrerequisiteChain(id: string): string[] {
    const visited = new Set<string>()
    const stack = [id]
    while (stack.length > 0) {
      const current = stack.pop()!
      const prereqs = this._prereqIndex.get(current)
      if (prereqs) {
        for (const prereq of prereqs) {
          if (!visited.has(prereq)) {
            visited.add(prereq)
            stack.push(prereq)
          }
        }
      }
    }
    return Array.from(visited)
  }

  /**
   * Concepts that list `id` as a prerequisite.
   */
  getDependents(id: string): string[] {
    return Array.from(this._prereqReverse.get(id) ?? [])
  }

  /**
   * Check if all prerequisites for `id` are in the completed set.
   */
  isMet(id: string, completedIds: Set<string>): boolean {
    const prereqs = this._prereqIndex.get(id)
    if (!prereqs || prereqs.size === 0) return true
    for (const prereq of prereqs) {
      if (!completedIds.has(prereq)) return false
    }
    return true
  }

  getReinforcements(id: string): string[] {
    return Array.from(this._reinforceIndex.get(id) ?? [])
  }

  getReinforcedBy(id: string): string[] {
    return Array.from(this._reinforceReverse.get(id) ?? [])
  }

  getContrasts(id: string): string[] {
    return Array.from(this._contrastIndex.get(id) ?? [])
  }

  getContrastedBy(id: string): string[] {
    return Array.from(this._contrastReverse.get(id) ?? [])
  }

  /**
   * BFS traversal from startId.
   * direction: 'forward' follows the edge direction (prereq/reinforce/contrast TO), 'backward' follows reverse (prereq/reinforce/contrast FROM).
   * edge: which edge type(s) to traverse.
   */
  traverseBFS(
    startId: string,
    direction: 'forward' | 'backward' = 'forward',
    edge: 'prerequisites' | 'reinforces' | 'contrasts' | 'all' = 'prerequisites',
  ): string[] {
    const visited = new Set<string>()
    const queue = [startId]
    visited.add(startId)

    while (queue.length > 0) {
      const current = queue.shift()!
      const neighbors = this._getEdgeNeighbors(current, direction, edge)
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor)
          queue.push(neighbor)
        }
      }
    }

    visited.delete(startId)
    return Array.from(visited)
  }

  /**
   * DFS traversal from startId.
   */
  traverseDFS(
    startId: string,
    direction: 'forward' | 'backward' = 'forward',
    edge: 'prerequisites' | 'reinforces' | 'contrasts' | 'all' = 'prerequisites',
  ): string[] {
    const visited = new Set<string>()
    const stack = [startId]

    while (stack.length > 0) {
      const current = stack.pop()!
      if (visited.has(current)) continue
      visited.add(current)

      const neighbors = this._getEdgeNeighbors(current, direction, edge)
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          stack.push(neighbor)
        }
      }
    }

    visited.delete(startId)
    return Array.from(visited)
  }

  /**
   * All concepts related via any edge type (prerequisite, reinforcement, contrast).
   * Includes both forward and reverse directions.
   */
  getRelatedConcepts(id: string): string[] {
    const related = new Set<string>()
    for (const c of this._prereqIndex.get(id) ?? []) related.add(c)
    for (const c of this._prereqReverse.get(id) ?? []) related.add(c)
    for (const c of this._reinforceIndex.get(id) ?? []) related.add(c)
    for (const c of this._reinforceReverse.get(id) ?? []) related.add(c)
    for (const c of this._contrastIndex.get(id) ?? []) related.add(c)
    for (const c of this._contrastReverse.get(id) ?? []) related.add(c)
    return Array.from(related)
  }

  /**
   * Returns a topological ordering of concept IDs based on prerequisite edges.
   * Concepts in cycles are returned in `impossible`.
   */
  topologicalSort(): TopoSortResult {
    const inDegree = new Map<string, number>()
    const adj = new Map<string, string[]>()

    for (const concept of this.getAll()) {
      if (!inDegree.has(concept.id)) inDegree.set(concept.id, 0)
      if (!adj.has(concept.id)) adj.set(concept.id, [])

      const prereqs = this._prereqIndex.get(concept.id)
      if (prereqs) {
        for (const prereq of prereqs) {
          if (!adj.has(prereq)) adj.set(prereq, [])
          adj.get(prereq)!.push(concept.id)
          inDegree.set(concept.id, (inDegree.get(concept.id) ?? 0) + 1)
        }
      }
    }

    const queue: string[] = []
    for (const [id, degree] of inDegree) {
      if (degree === 0) queue.push(id)
    }

    const order: string[] = []
    while (queue.length > 0) {
      const node = queue.shift()!
      order.push(node)

      const neighbors = adj.get(node) ?? []
      for (const neighbor of neighbors) {
        const newDegree = (inDegree.get(neighbor) ?? 1) - 1
        inDegree.set(neighbor, newDegree)
        if (newDegree === 0) {
          queue.push(neighbor)
        }
      }
    }

    const allIds = new Set(this.getAll().map(c => c.id))
    const ordered = new Set(order)
    const impossible: string[] = []
    for (const id of allIds) {
      if (!ordered.has(id)) {
        impossible.push(id)
      }
    }

    return { order, impossible }
  }

  /**
   * Returns concept IDs whose prerequisites are all satisfied by `completedIds`.
   */
  getReadyConcepts(completedIds: Set<string>): string[] {
    const ready: string[] = []
    for (const concept of this.getAll()) {
      if (this.isMet(concept.id, completedIds)) {
        ready.push(concept.id)
      }
    }
    return ready
  }

  getByLevel(level: CefrLevel): Concept[] {
    const ids = this._conceptsByLevel.get(level)
    if (!ids) return []
    return Array.from(ids)
      .map(id => this._conceptsById.get(id)!)
      .filter(Boolean)
  }

  getByTaxonomy(taxonomyId: string): Concept[] {
    const ids = this._conceptsByTaxonomy.get(taxonomyId)
    if (!ids) return []
    return Array.from(ids)
      .map(id => this._conceptsById.get(id)!)
      .filter(Boolean)
  }

  /**
   * Search concepts by name or ID (case-insensitive substring match).
   */
  search(query: string): Concept[] {
    const lower = query.toLowerCase()
    return this.getAll().filter(c =>
      c.name.toLowerCase().includes(lower) || c.id.toLowerCase().includes(lower),
    )
  }

  /**
   * Concepts with no prerequisites.
   */
  getRootConcepts(): Concept[] {
    return this.getAll().filter(c => {
      const prereqs = this._prereqIndex.get(c.id)
      return !prereqs || prereqs.size === 0
    })
  }

  validate(taxonomyRegistry?: TaxonomyRegistry): IntegrityIssue[] {
    const issues: IntegrityIssue[] = []
    const allIds = new Set(this._conceptsById.keys())

    for (const concept of this.getAll()) {
      this._checkEdgesExist(concept, 'prerequisites', allIds, issues)
      this._checkEdgesExist(concept, 'reinforces', allIds, issues)
      this._checkEdgesExist(concept, 'contrasts', allIds, issues)

      this._checkSelfRef(concept, 'prerequisites', issues)
      this._checkSelfRef(concept, 'reinforces', issues)
      this._checkSelfRef(concept, 'contrasts', issues)

      if (taxonomyRegistry) {
        const resolved = taxonomyRegistry.resolveAlias(concept.taxonomy)
        if (!resolved || !taxonomyRegistry.has(resolved)) {
          issues.push({
            type: 'warning',
            message: `Concept "${concept.id}" references non-existent taxonomy "${concept.taxonomy}"`,
          })
        }
      }

      if (concept.reinforces.length > 0 && concept.contrasts.length > 0) {
        const reinforceSet = new Set(concept.reinforces)
        const overlap = concept.contrasts.filter(c => reinforceSet.has(c))
        for (const target of overlap) {
          issues.push({
            type: 'warning',
            message: `Concept "${concept.id}" both reinforces and contrasts "${target}"`,
          })
        }
      }
    }

    const { impossible } = this.topologicalSort()
    if (impossible.length > 0) {
      issues.push({
        type: 'error',
        message: `Circular dependency in prerequisite graph involving: ${impossible.join(', ')}`,
      })
    }

    return issues
  }

  private _addIndexes(concept: Concept): void {
    if (!this._conceptsByTaxonomy.has(concept.taxonomy)) {
      this._conceptsByTaxonomy.set(concept.taxonomy, new Set())
    }
    this._conceptsByTaxonomy.get(concept.taxonomy)!.add(concept.id)

    if (!this._conceptsByLevel.has(concept.level)) {
      this._conceptsByLevel.set(concept.level, new Set())
    }
    this._conceptsByLevel.get(concept.level)!.add(concept.id)

    this._addEdgeIndex(concept, 'prerequisites', this._prereqIndex, this._prereqReverse)
    this._addEdgeIndex(concept, 'reinforces', this._reinforceIndex, this._reinforceReverse)
    this._addEdgeIndex(concept, 'contrasts', this._contrastIndex, this._contrastReverse)
  }

  private _removeIndexes(concept: Concept): void {
    const taxSet = this._conceptsByTaxonomy.get(concept.taxonomy)
    if (taxSet) {
      taxSet.delete(concept.id)
      if (taxSet.size === 0) this._conceptsByTaxonomy.delete(concept.taxonomy)
    }

    const levelSet = this._conceptsByLevel.get(concept.level)
    if (levelSet) {
      levelSet.delete(concept.id)
      if (levelSet.size === 0) this._conceptsByLevel.delete(concept.level)
    }

    this._removeEdgeIndex(concept, 'prerequisites', this._prereqIndex, this._prereqReverse)
    this._removeEdgeIndex(concept, 'reinforces', this._reinforceIndex, this._reinforceReverse)
    this._removeEdgeIndex(concept, 'contrasts', this._contrastIndex, this._contrastReverse)

    const conceptId = concept.id
    for (const prereqs of this._prereqIndex.values()) prereqs.delete(conceptId)
    for (const reinforces of this._reinforceIndex.values()) reinforces.delete(conceptId)
    for (const contrasts of this._contrastIndex.values()) contrasts.delete(conceptId)

    this._prereqReverse.delete(conceptId)
    this._reinforceReverse.delete(conceptId)
    this._contrastReverse.delete(conceptId)
  }

  private _addEdgeIndex(
    concept: Concept,
    field: 'prerequisites' | 'reinforces' | 'contrasts',
    forward: Map<string, Set<string>>,
    reverse: Map<string, Set<string>>,
  ): void {
    const targets = concept[field]
    if (targets.length === 0) return

    // Forward: concept → targets
    const fwdSet = new Set(targets)
    forward.set(concept.id, fwdSet)

    // Reverse: targets → concept
    for (const target of targets) {
      if (!reverse.has(target)) {
        reverse.set(target, new Set())
      }
      reverse.get(target)!.add(concept.id)
    }
  }

  private _removeEdgeIndex(
    concept: Concept,
    field: 'prerequisites' | 'reinforces' | 'contrasts',
    forward: Map<string, Set<string>>,
    reverse: Map<string, Set<string>>,
  ): void {
    forward.delete(concept.id)

    const targets = concept[field]
    if (targets) {
      for (const target of targets) {
        const revSet = reverse.get(target)
        if (revSet) {
          revSet.delete(concept.id)
          if (revSet.size === 0) reverse.delete(target)
        }
      }
    }
  }

  private _checkEdgesExist(
    concept: Concept,
    field: 'prerequisites' | 'reinforces' | 'contrasts',
    allIds: Set<string>,
    issues: IntegrityIssue[],
  ): void {
    const targets = concept[field] ?? []
    for (const target of targets) {
      if (!allIds.has(target)) {
        issues.push({
          type: 'error',
          message: `Concept "${concept.id}" has ${field} referencing non-existent concept "${target}"`,
        })
      }
    }
  }

  private _checkSelfRef(
    concept: Concept,
    field: 'prerequisites' | 'reinforces' | 'contrasts',
    issues: IntegrityIssue[],
  ): void {
    const targets = concept[field] ?? []
    if (targets.includes(concept.id)) {
      issues.push({
        type: 'error',
        message: `Concept "${concept.id}" references itself in ${field}`,
      })
    }
  }

  private _getEdgeNeighbors(
    id: string,
    direction: 'forward' | 'backward',
    edge: 'prerequisites' | 'reinforces' | 'contrasts' | 'all',
  ): string[] {
    const neighbors = new Set<string>()

    const edgeTypes: Array<'prerequisites' | 'reinforces' | 'contrasts'> =
      edge === 'all' ? ['prerequisites', 'reinforces', 'contrasts'] : [edge]

    for (const type of edgeTypes) {
      let idx: Map<string, Set<string>>
      // "forward" follows the edge direction: from concept to its targets (prereqs/reinforces/contrasts)
      // "backward" follows reverse: from concept to things that point to it (dependents/reinforcedBy/contrastedBy)
      if (type === 'prerequisites') {
        idx = direction === 'forward' ? this._prereqIndex : this._prereqReverse
      } else if (type === 'reinforces') {
        idx = direction === 'forward' ? this._reinforceIndex : this._reinforceReverse
      } else {
        idx = direction === 'forward' ? this._contrastIndex : this._contrastReverse
      }
      const targets = idx.get(id)
      if (targets) {
        for (const t of targets) neighbors.add(t)
      }
    }

    return Array.from(neighbors)
  }
}

let _instance: ConceptRegistry | null = null

export function initConceptRegistry(): ConceptRegistry {
  if (!_instance) {
    _instance = new ConceptRegistry()
    try {
      const raw = readFileSync(join(__dirname, 'data', 'concepts.json'), 'utf-8')
      const parsed = ConceptSchema.array().parse(JSON.parse(raw))
      for (const concept of parsed) {
        _instance.add(concept)
      }
    } catch {
      // Keep an empty registry when canonical data is unavailable.
    }
  }
  return _instance
}

export function getConceptRegistry(): ConceptRegistry {
  if (!_instance) {
    throw new Error('ConceptRegistry not initialized. Call initConceptRegistry() first.')
  }
  return _instance
}

export function hasConceptRegistry(): boolean {
  return _instance !== null
}

export function resetConceptRegistry(): void {
  _instance = null
}
