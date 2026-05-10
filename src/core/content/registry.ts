import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ContentPackManifestSchema, LessonSchema, ResourceSchema } from './schemas.js'
import type { ContentPackManifest, Lesson, Exercise, Resource, ResourceType } from './schemas.js'
import type { CefrLevel, SkillTrack } from '../schemas/common.js'
import { checkDependencies, dependencyIssues } from './dependencyCheck.js'

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface PackInfo {
  packId: string
  name: string
  version: string
  description: string
  author?: string
  license?: string
  levels: CefrLevel[]
  tracks: SkillTrack[]
  lessonCount: number
  resourceCount?: number
  minAppVersion: string
  createdAt: string
  updatedAt: string
  manifest: ContentPackManifest
}

export interface ExerciseRef {
  exercise: Exercise
  lessonId: string
  lessonTitle: string
  packId: string
  track: SkillTrack
  level: CefrLevel
}

export interface ResourceRef {
  resource: Resource
  packId: string
}

export interface RegistrySnapshot {
  version: number
  builtAt: string
  contentDir: string
  packs: Array<{
    packId: string
    name: string
    version: string
    levels: string[]
    tracks: string[]
    lessonCount: number
    resourceCount?: number
  }>
  lessonIds: string[]
  lessonCount: number
  resourceIds: string[]
  resourceCount: number
}

export interface IntegrityIssue {
  type: 'error' | 'warning'
  message: string
}

// ─────────────────────────────────────────────────────────────
// ContentRegistry
// ─────────────────────────────────────────────────────────────

export class ContentRegistry {
  // Pack indices
  private _packsById = new Map<string, PackInfo>()
  private _packIds: string[] = []

  // Lesson indices
  private _lessonsById = new Map<string, Lesson & { packId: string }>()
  private _lessonIds: string[] = []

  // Indexed lookups
  private _lessonsByTrack = new Map<SkillTrack, Array<Lesson & { packId: string }>>()
  private _lessonsByLevel = new Map<CefrLevel, Array<Lesson & { packId: string }>>()
  private _exercisesByLesson = new Map<string, ExerciseRef[]>()

  // Resource indices
  private _resourcesById = new Map<string, Resource & { packId: string }>()
  private _resourceIds: string[] = []
  private _resourcesByType = new Map<ResourceType, Array<Resource & { packId: string }>>()
  private _resourcesByLevel = new Map<CefrLevel, Array<Resource & { packId: string }>>()

  // State
  private _contentDir: string = ''
  private _built = false

  // ── Accessors ──

  get contentDir(): string {
    return this._contentDir
  }

  get isBuilt(): boolean {
    return this._built
  }

  get packCount(): number {
    return this._packsById.size
  }

  get lessonCount(): number {
    return this._lessonsById.size
  }

  // ── Build / Rebuild ──

  build(contentDir: string): void {
    this._contentDir = contentDir
    this._packsById.clear()
    this._packIds = []
    this._lessonsById.clear()
    this._lessonIds = []
    this._lessonsByTrack.clear()
    this._lessonsByLevel.clear()
    this._exercisesByLesson.clear()
    this._resourcesById.clear()
    this._resourceIds = []
    this._resourcesByType.clear()
    this._resourcesByLevel.clear()
    this._built = false

    let entries: string[]
    try {
      entries = readdirSync(contentDir, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name)
    } catch {
      // contentDir doesn't exist yet — empty registry
      this._built = true
      return
    }

    for (const packId of entries) {
      this._loadPack(contentDir, packId)
    }

    this._packIds.sort()
    this._built = true
  }

  rebuild(): void {
    if (!this._contentDir) {
      throw new Error('ContentRegistry: cannot rebuild — no contentDir set. Call build() first.')
    }
    this.build(this._contentDir)
  }

  // ── Pack lookups ──

  getPack(packId: string): PackInfo | undefined {
    return this._packsById.get(packId)
  }

  getPacks(): PackInfo[] {
    return this._packIds.map(id => this._packsById.get(id)!).filter(Boolean)
  }

  hasPack(packId: string): boolean {
    return this._packsById.has(packId)
  }

  get totalPacks(): number {
    return this._packsById.size
  }

  // ── Lesson lookups ──

  getLesson(lessonId: string): (Lesson & { packId: string }) | undefined {
    return this._lessonsById.get(lessonId)
  }

  hasLesson(lessonId: string): boolean {
    return this._lessonsById.has(lessonId)
  }

  getAllLessons(): Array<Lesson & { packId: string }> {
    return this._lessonIds.map(id => this._lessonsById.get(id)!).filter(Boolean)
  }

  getLessonsByTrack(track: SkillTrack): Array<Lesson & { packId: string }> {
    return this._lessonsByTrack.get(track) ?? []
  }

  getLessonsByLevel(level: CefrLevel): Array<Lesson & { packId: string }> {
    return this._lessonsByLevel.get(level) ?? []
  }

  getLessonsByTrackAndLevel(track: SkillTrack, level: CefrLevel): Array<Lesson & { packId: string }> {
    return (this._lessonsByTrack.get(track) ?? [])
      .filter(l => l.level === level)
  }

  // ── Exercise lookups ──

  getExercisesByLesson(lessonId: string): ExerciseRef[] {
    return this._exercisesByLesson.get(lessonId) ?? []
  }

  getAllExercises(): ExerciseRef[] {
    const all: ExerciseRef[] = []
    for (const refs of this._exercisesByLesson.values()) {
      all.push(...refs)
    }
    return all
  }

  getExercisesByTrack(track: SkillTrack): ExerciseRef[] {
    return this.getAllExercises().filter(ref => ref.track === track)
  }

  // ── Resource lookups ──

  get resourceCount(): number {
    return this._resourcesById.size
  }

  getResource(resourceId: string): (Resource & { packId: string }) | undefined {
    return this._resourcesById.get(resourceId)
  }

  hasResource(resourceId: string): boolean {
    return this._resourcesById.has(resourceId)
  }

  getAllResources(): Array<Resource & { packId: string }> {
    return this._resourceIds.map(id => this._resourcesById.get(id)!).filter(Boolean)
  }

  getResourcesByType(type: ResourceType): Array<Resource & { packId: string }> {
    return this._resourcesByType.get(type) ?? []
  }

  getResourcesByLevel(level: CefrLevel): Array<Resource & { packId: string }> {
    return this._resourcesByLevel.get(level) ?? []
  }

  getResourcesForConcept(conceptId: string): Array<Resource & { packId: string }> {
    return this.getAllResources().filter(r => r.concepts.includes(conceptId))
  }

  getResourcesByPack(packId: string): Array<Resource & { packId: string }> {
    return this.getAllResources().filter(r => r.packId === packId)
  }

  getResourceRefsByLesson(lessonId: string): ResourceRef[] {
    const lesson = this._lessonsById.get(lessonId)
    if (!lesson) return []
    return lesson.resources
      .map(id => {
        const resource = this._resourcesById.get(id)
        return resource ? { resource: resource as Resource, packId: resource.packId } : null
      })
      .filter((r): r is ResourceRef => r !== null)
  }

  // ── Stats ──

  getTrackLessonCounts(): Record<SkillTrack, number> {
    const counts: Record<string, number> = {}
    for (const [track, lessons] of this._lessonsByTrack) {
      counts[track] = lessons.length
    }
    return counts as Record<SkillTrack, number>
  }

  getLevelLessonCounts(): Record<CefrLevel, number> {
    const counts: Record<string, number> = {}
    for (const [level, lessons] of this._lessonsByLevel) {
      counts[level] = lessons.length
    }
    return counts as Record<CefrLevel, number>
  }

  // ── Integrity check ──

  integrityCheck(): IntegrityIssue[] {
    const issues: IntegrityIssue[] = []
    const lessonIds = new Set<string>()

    // Check for duplicate lesson IDs
    for (const lesson of this.getAllLessons()) {
      if (lessonIds.has(lesson.id)) {
        issues.push({
          type: 'error',
          message: `Duplicate lesson id "${lesson.id}" found in pack "${lesson.packId}"`,
        })
      }
      lessonIds.add(lesson.id)
    }

    // Check packs have at least one lesson
    for (const pack of this.getPacks()) {
      const packLessons = this.getAllLessons().filter(l => l.packId === pack.packId)
      if (packLessons.length === 0) {
        issues.push({
          type: 'warning',
          message: `Pack "${pack.packId}" has 0 lessons loaded`,
        })
      }
    }

    for (const lesson of this.getAllLessons()) {
      for (const resourceId of lesson.resources) {
        if (!this._resourcesById.has(resourceId)) {
          issues.push({
            type: 'warning',
            message: `Lesson "${lesson.id}" in pack "${lesson.packId}" references missing resource "${resourceId}"`,
          })
        }
      }
    }

    for (const pack of this.getPacks()) {
      if (pack.resourceCount && pack.resourceCount > 0) {
        const packResources = this.getAllResources().filter(r => r.packId === pack.packId)
        if (packResources.length === 0) {
          issues.push({
            type: 'warning',
            message: `Pack "${pack.packId}" declares ${pack.resourceCount} resources but none were loaded`,
          })
        }
      }
    }

    // Dependency graph validation: cycles, cross-pack deps, missing prereqs
    const depReport = checkDependencies(this.getAllLessons())
    issues.push(...dependencyIssues(depReport))

    return issues
  }

  // ── Serialization support ──

  toSnapshot(): RegistrySnapshot {
    return {
      version: 1,
      builtAt: new Date().toISOString(),
      contentDir: this._contentDir,
      packs: this.getPacks().map(p => ({
        packId: p.packId,
        name: p.name,
        version: p.version,
        levels: [...p.levels],
        tracks: [...p.tracks],
        lessonCount: p.lessonCount,
        resourceCount: p.resourceCount,
      })),
      lessonIds: [...this._lessonIds],
      lessonCount: this._lessonIds.length,
      resourceIds: [...this._resourceIds],
      resourceCount: this._resourceIds.length,
    }
  }

  // ── Internal ──

  private _loadPack(contentDir: string, packId: string): void {
    const packDir = join(contentDir, packId)
    const manifestPath = join(packDir, 'manifest.json')

    if (!existsSync(manifestPath)) return

    let manifest: ContentPackManifest
    try {
      const raw = readFileSync(manifestPath, 'utf-8')
      manifest = ContentPackManifestSchema.parse(JSON.parse(raw))
    } catch {
      return
    }

    // Validate packId matches manifest
    if (manifest.id !== packId) return

    const packInfo: PackInfo = {
      packId: manifest.id,
      name: manifest.name,
      version: manifest.version,
      description: manifest.description,
      author: manifest.author,
      license: manifest.license,
      levels: [...manifest.levels],
      tracks: [...manifest.tracks],
      lessonCount: manifest.lessonCount,
      resourceCount: manifest.resourceCount,
      minAppVersion: manifest.minAppVersion,
      createdAt: manifest.createdAt,
      updatedAt: manifest.updatedAt,
      manifest,
    }

    this._packsById.set(packInfo.packId, packInfo)
    this._packIds.push(packInfo.packId)

    // Load lessons
    const lessonsDir = join(packDir, 'lessons')
    if (!existsSync(lessonsDir) || !statSync(lessonsDir).isDirectory()) return

    const trackDirs = readdirSync(lessonsDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)

    for (const track of trackDirs) {
      const trackDir = join(lessonsDir, track)
      const lessonFiles = readdirSync(trackDir).filter(f => f.endsWith('.json'))

      for (const file of lessonFiles) {
        try {
          const raw = readFileSync(join(trackDir, file), 'utf-8')
          const lesson = LessonSchema.parse(JSON.parse(raw))
          const lessonWithPack = { ...lesson, packId }

          this._lessonsById.set(lesson.id, lessonWithPack)
          this._lessonIds.push(lesson.id)

          // Index by track
          if (!this._lessonsByTrack.has(lesson.track)) {
            this._lessonsByTrack.set(lesson.track, [])
          }
          this._lessonsByTrack.get(lesson.track)!.push(lessonWithPack)

          // Index by level
          if (!this._lessonsByLevel.has(lesson.level)) {
            this._lessonsByLevel.set(lesson.level, [])
          }
          this._lessonsByLevel.get(lesson.level)!.push(lessonWithPack)

          // Index exercises
          const exerciseRefs: ExerciseRef[] = lesson.exercises.map(ex => ({
            exercise: ex,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            packId,
            track: lesson.track,
            level: lesson.level,
          }))
          this._exercisesByLesson.set(lesson.id, exerciseRefs)
        } catch {
          // Skip invalid lesson files
        }
      }
    }

    const resourcesDir = join(packDir, 'resources')
    if (existsSync(resourcesDir) && statSync(resourcesDir).isDirectory()) {
      const resourceTypeDirs = readdirSync(resourcesDir, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name)

      for (const typeDir of resourceTypeDirs) {
        const typeDirPath = join(resourcesDir, typeDir)
        const resourceFiles = readdirSync(typeDirPath).filter(f => f.endsWith('.json'))

        for (const file of resourceFiles) {
          try {
            const raw = readFileSync(join(typeDirPath, file), 'utf-8')
            const resource = ResourceSchema.parse(JSON.parse(raw))
            const resourceWithPack = { ...resource, packId }

            this._resourcesById.set(resource.id, resourceWithPack)
            this._resourceIds.push(resource.id)

            if (!this._resourcesByType.has(resource.type)) {
              this._resourcesByType.set(resource.type, [])
            }
            this._resourcesByType.get(resource.type)!.push(resourceWithPack)

            if (!this._resourcesByLevel.has(resource.level)) {
              this._resourcesByLevel.set(resource.level, [])
            }
            this._resourcesByLevel.get(resource.level)!.push(resourceWithPack)
          } catch {
          }
        }
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Module-level singleton
// ─────────────────────────────────────────────────────────────

let _instance: ContentRegistry | null = null

/**
 * Initialize the global ContentRegistry from a content directory.
 * Builds indices by scanning the filesystem.
 */
export function initRegistry(contentDir: string): ContentRegistry {
  if (!_instance) {
    _instance = new ContentRegistry()
  }
  _instance.build(contentDir)
  return _instance
}

/**
 * Get the global ContentRegistry instance.
 * Throws if not yet initialized — call initRegistry() first.
 */
export function getRegistry(): ContentRegistry {
  if (!_instance) {
    throw new Error('ContentRegistry not initialized. Call initRegistry(contentDir) first.')
  }
  return _instance
}

/**
 * Check if the global registry has been initialized.
 */
export function hasRegistry(): boolean {
  return _instance !== null && _instance.isBuilt
}

/**
 * Reset the global registry (for testing).
 */
export function resetRegistry(): void {
  _instance = null
}
