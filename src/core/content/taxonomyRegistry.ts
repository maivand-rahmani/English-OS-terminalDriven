import type { IntegrityIssue } from './registry.js'
import type { Lesson } from './schemas.js'

// ── Types ──

export interface TaxonomyEntry {
  id: string
  label: string
  parentId?: string
  aliases: string[]
  description?: string
}

// ── TaxonomyRegistry ──

export class TaxonomyRegistry {
  private _entriesById = new Map<string, TaxonomyEntry>()
  private _childrenByParent = new Map<string, string[]>()
  private _aliasesToId = new Map<string, string>()
  private _topicToLessons = new Map<string, Set<string>>()
  private _lessonToTopics = new Map<string, Set<string>>()

  // ── CRUD ──

  add(entry: TaxonomyEntry): void {
    // Clean up old parent link if this is an update
    const existing = this._entriesById.get(entry.id)
    if (existing && existing.parentId) {
      this._removeFromParentList(existing.id, existing.parentId)
    }

    // Clean up old aliases
    if (existing) {
      for (const alias of existing.aliases) {
        if (this._aliasesToId.get(alias) === entry.id) {
          this._aliasesToId.delete(alias)
        }
      }
    }

    this._entriesById.set(entry.id, entry)

    // Index parent-child
    if (entry.parentId) {
      if (!this._childrenByParent.has(entry.parentId)) {
        this._childrenByParent.set(entry.parentId, [])
      }
      const siblings = this._childrenByParent.get(entry.parentId)!
      if (!siblings.includes(entry.id)) {
        siblings.push(entry.id)
      }
    }

    // Index aliases (first-registered-wins)
    if (!this._aliasesToId.has(entry.id)) {
      this._aliasesToId.set(entry.id, entry.id)
    }
    for (const alias of entry.aliases) {
      if (!this._aliasesToId.has(alias)) {
        this._aliasesToId.set(alias, entry.id)
      }
    }
  }

  get(id: string): TaxonomyEntry | undefined {
    return this._entriesById.get(id)
  }

  has(id: string): boolean {
    return this._entriesById.has(id)
  }

  getAll(): TaxonomyEntry[] {
    return Array.from(this._entriesById.values())
  }

  remove(id: string): boolean {
    const entry = this._entriesById.get(id)
    if (!entry) return false

    // Remove from parent's children list
    if (entry.parentId) {
      this._removeFromParentList(id, entry.parentId)
    }

    // Remove alias entries
    for (const alias of entry.aliases) {
      this._aliasesToId.delete(alias)
    }
    this._aliasesToId.delete(id)

    this._entriesById.delete(id)
    this._childrenByParent.delete(id)

    // Remove indexing data
    this._topicToLessons.delete(id)
    for (const [, lessons] of this._topicToLessons) {
      lessons.delete(id)
    }
    for (const [, topics] of this._lessonToTopics) {
      topics.delete(id)
    }

    return true
  }

  clear(): void {
    this._entriesById.clear()
    this._childrenByParent.clear()
    this._aliasesToId.clear()
    this._topicToLessons.clear()
    this._lessonToTopics.clear()
  }

  // ── Hierarchy ──

  getChildren(parentId: string): TaxonomyEntry[] {
    const childIds = this._childrenByParent.get(parentId) ?? []
    return childIds.map(id => this._entriesById.get(id)).filter(Boolean) as TaxonomyEntry[]
  }

  getParent(childId: string): TaxonomyEntry | undefined {
    const child = this._entriesById.get(childId)
    if (!child || !child.parentId) return undefined
    return this._entriesById.get(child.parentId)
  }

  getAncestors(id: string): TaxonomyEntry[] {
    const ancestors: TaxonomyEntry[] = []
    let current = this._entriesById.get(id)

    while (current && current.parentId) {
      const parent = this._entriesById.get(current.parentId)
      if (parent) {
        ancestors.push(parent)
        current = parent
      } else {
        break
      }
    }

    return ancestors
  }

  getDescendants(id: string): TaxonomyEntry[] {
    const descendants: TaxonomyEntry[] = []
    const stack = [id]

    while (stack.length > 0) {
      const currentId = stack.pop()!
      const children = this._childrenByParent.get(currentId) ?? []
      for (const childId of children) {
        const child = this._entriesById.get(childId)
        if (child) {
          descendants.push(child)
          stack.push(childId)
        }
      }
    }

    return descendants
  }

  getRoots(): TaxonomyEntry[] {
    return this.getAll().filter(e => !e.parentId)
  }

  // ── Aliases ──

  resolveAlias(alias: string): string | undefined {
    return this._aliasesToId.get(alias)
  }

  // ── Indexing ──

  indexLesson(lessonId: string, tags: string[]): string[] {
    const matched: string[] = []

    // Always record the lesson in topic index
    if (!this._lessonToTopics.has(lessonId)) {
      this._lessonToTopics.set(lessonId, new Set())
    }

    for (const tag of tags) {
      const canonicalId = this.resolveAlias(tag)
      if (canonicalId && this._entriesById.has(canonicalId)) {
        matched.push(canonicalId)

        // Index topic → lesson
        if (!this._topicToLessons.has(canonicalId)) {
          this._topicToLessons.set(canonicalId, new Set())
        }
        this._topicToLessons.get(canonicalId)!.add(lessonId)

        // Index lesson → topic
        this._lessonToTopics.get(lessonId)!.add(canonicalId)
      }
    }

    return matched
  }

  indexAllLessons(lessons: Array<Lesson & { packId: string }>): void {
    for (const lesson of lessons) {
      this.indexLesson(lesson.id, lesson.tags)
    }
  }

  getLessonsForTopic(topicId: string): string[] {
    const set = this._topicToLessons.get(topicId)
    return set ? Array.from(set) : []
  }

  getTopicsForLesson(lessonId: string): string[] {
    const set = this._lessonToTopics.get(lessonId)
    return set ? Array.from(set) : []
  }

  // ── Search ──

  search(query: string): TaxonomyEntry[] {
    const lowerQuery = query.toLowerCase()
    return this.getAll().filter(entry => {
      if (entry.label.toLowerCase().includes(lowerQuery)) return true
      if (entry.aliases.some(a => a.toLowerCase().includes(lowerQuery))) return true
      return false
    })
  }

  // ── Validation ──

  validate(): IntegrityIssue[] {
    const issues: IntegrityIssue[] = []

    for (const entry of this.getAll()) {
      // Check orphan parent references
      if (entry.parentId && !this._entriesById.has(entry.parentId)) {
        issues.push({
          type: 'error',
          message: `Taxonomy entry "${entry.id}" references non-existent parent "${entry.parentId}"`,
        })
      }

      // Check self-referencing parent
      if (entry.parentId === entry.id) {
        issues.push({
          type: 'error',
          message: `Taxonomy entry "${entry.id}" references itself as parent`,
        })
      }
    }

    // Check hierarchy cycles using iterative DFS with explicit stack
    const color = new Map<string, 'white' | 'gray' | 'black'>()
    for (const entry of this.getAll()) {
      color.set(entry.id, 'white')
    }

    const ancestors = new Map<string, string | null>()

    for (const entry of this.getAll()) {
      if (color.get(entry.id) !== 'white') continue

      const stack: string[] = [entry.id]
      ancestors.set(entry.id, null)

      while (stack.length > 0) {
        const nodeId = stack[stack.length - 1]
        const nodeColor = color.get(nodeId)

        if (nodeColor === 'gray') {
          color.set(nodeId, 'black')
          stack.pop()
          continue
        }

        if (nodeColor === 'black') {
          stack.pop()
          continue
        }

        color.set(nodeId, 'gray')

        const children = this._childrenByParent.get(nodeId) ?? []
        let pushed = false
        for (const childId of children) {
          const childColor = color.get(childId)
          if (childColor === 'gray') {
            issues.push({
              type: 'error',
              message: 'Circular dependency detected in taxonomy hierarchy',
            })
            break
          }
          if (childColor === 'white') {
            ancestors.set(childId, nodeId)
            stack.push(childId)
            pushed = true
          }
        }

        if (issues.length > 0) break
        if (!pushed) {
          color.set(nodeId, 'black')
          stack.pop()
        }
      }

      if (issues.length > 0) break
    }

    return issues
  }

  // ── Analytics ──

  getTopicCoverage(): Array<{ topicId: string; label: string; lessonCount: number }> {
    return this.getAll().map(entry => ({
      topicId: entry.id,
      label: entry.label,
      lessonCount: this._topicToLessons.get(entry.id)?.size ?? 0,
    }))
  }

  getUncoveredTopics(): TaxonomyEntry[] {
    return this.getAll().filter(entry => {
      const count = this._topicToLessons.get(entry.id)?.size ?? 0
      return count === 0
    })
  }

  getUntaggedLessons(): string[] {
    const taggedLessons = new Set<string>()
    for (const lessons of this._topicToLessons.values()) {
      for (const lessonId of lessons) {
        taggedLessons.add(lessonId)
      }
    }

    const allLessons = new Set<string>()
    for (const lessons of this._lessonToTopics.keys()) {
      allLessons.add(lessons)
    }

    const untagged: string[] = []
    for (const lessonId of allLessons) {
      const topics = this._lessonToTopics.get(lessonId)
      if (!topics || topics.size === 0) {
        untagged.push(lessonId)
      }
    }

    return untagged
  }

  // ── Internal ──

  private _removeFromParentList(childId: string, parentId: string): void {
    const siblings = this._childrenByParent.get(parentId)
    if (siblings) {
      const idx = siblings.indexOf(childId)
      if (idx !== -1) siblings.splice(idx, 1)
    }
  }
}
