import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ContentPackManifestSchema, LessonSchema, ResourceSchema } from './schemas.js'
import type { ContentPackManifest, Lesson, Resource } from './schemas.js'

export interface ListPacksResult {
  packId: string
  name: string
  version: string
  levels: string[]
  tracks: string[]
  lessonCount: number
  description: string
}

export interface AvailablePackResult extends ListPacksResult {
  sourcePath: string
  installed: boolean
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

function parseManifestAtPath(manifestPath: string): ListPacksResult | null {
  try {
    const raw = readFileSync(manifestPath, 'utf-8')
    const parsed = JSON.parse(raw)
    const manifest = ContentPackManifestSchema.parse(parsed)
    return {
      packId: manifest.id,
      name: manifest.name,
      version: manifest.version,
      levels: manifest.levels,
      tracks: manifest.tracks,
      lessonCount: manifest.lessonCount,
      description: manifest.description,
    }
  } catch {
    return null
  }
}

export function resolveBundledContentDir(): string | null {
  const candidates = [
    resolve(__dirname, '../../content'),
    resolve(__dirname, '../../../src/content'),
  ]

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }

  return null
}

export function discoverPacks(contentDir: string): ListPacksResult[] {
  let entries
  try {
    entries = readdirSync(contentDir, { withFileTypes: true })
  } catch {
    return []
  }

  const packs: ListPacksResult[] = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue

    const manifestPath = join(contentDir, entry.name, 'manifest.json')
    const manifest = parseManifestAtPath(manifestPath)
    if (manifest) {
      packs.push(manifest)
    }
  }

  packs.sort((a, b) => a.packId.localeCompare(b.packId))
  return packs
}

export function discoverBundledPacks(contentDir?: string): AvailablePackResult[] {
  const bundledDir = resolveBundledContentDir()
  if (!bundledDir) {
    return []
  }

  let entries
  try {
    entries = readdirSync(bundledDir, { withFileTypes: true })
  } catch {
    return []
  }

  const installedPackIds = new Set(contentDir ? discoverPacks(contentDir).map((pack) => pack.packId) : [])
  const packs: AvailablePackResult[] = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const sourcePath = join(bundledDir, entry.name)
    const manifest = parseManifestAtPath(join(sourcePath, 'manifest.json'))
    if (!manifest) continue

    packs.push({
      ...manifest,
      sourcePath,
      installed: installedPackIds.has(manifest.packId),
    })
  }

  packs.sort((a, b) => a.packId.localeCompare(b.packId))
  return packs
}

export function loadManifest(packDir: string): ContentPackManifest {
  const manifestPath = join(packDir, 'manifest.json')
  const raw = readFileSync(manifestPath, 'utf-8')
  const parsed = JSON.parse(raw)
  return ContentPackManifestSchema.parse(parsed)
}

export function loadLesson(packDir: string, lessonId: string): Lesson | null {
  const tracksDir = join(packDir, 'lessons')
  let trackDirs: string[]
  try {
    trackDirs = readdirSync(tracksDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
  } catch {
    return null
  }

  for (const track of trackDirs) {
    const lessonPath = join(tracksDir, track, `${lessonId}.json`)
    if (!existsSync(lessonPath)) continue

    try {
      const raw = readFileSync(lessonPath, 'utf-8')
      const parsed = JSON.parse(raw)
      return LessonSchema.parse(parsed)
    } catch {
      return null
    }
  }

  return null
}

export function findLessonById(contentDir: string, lessonId: string): { pack: ListPacksResult; lesson: Lesson } | null {
  const packs = discoverPacks(contentDir)

  for (const pack of packs) {
    const lesson = loadLesson(join(contentDir, pack.packId), lessonId)
    if (lesson !== null) {
      return { pack, lesson }
    }
  }

  return null
}

export function loadLessonsByTrack(contentDir: string, track: string): Lesson[] {
  const packs = discoverPacks(contentDir)
  const results: Lesson[] = []

  for (const pack of packs) {
    const packDir = join(contentDir, pack.packId)
    const tracksDir = join(packDir, 'lessons')
    let trackDirs: string[]
    try {
      trackDirs = readdirSync(tracksDir, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name)
    } catch {
      continue
    }

    if (!trackDirs.includes(track)) continue

    const lessonDir = join(tracksDir, track)
    let lessonFiles: string[]
    try {
      lessonFiles = readdirSync(lessonDir).filter(f => f.endsWith('.json'))
    } catch {
      continue
    }

    for (const file of lessonFiles) {
      try {
        const raw = readFileSync(join(lessonDir, file), 'utf-8')
        const parsed = JSON.parse(raw)
        results.push(LessonSchema.parse(parsed))
      } catch {
        // Skip invalid lesson files
      }
    }
  }

  return results
}

export function loadResource(packDir: string, resourceId: string): Resource | null {
  const resourcesDir = join(packDir, 'resources')
  let typeDirs: string[]
  try {
    typeDirs = readdirSync(resourcesDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
  } catch {
    return null
  }

  for (const type of typeDirs) {
    const resourcePath = join(resourcesDir, type, `${resourceId}.json`)
    if (!existsSync(resourcePath)) continue

    try {
      const raw = readFileSync(resourcePath, 'utf-8')
      const parsed = JSON.parse(raw)
      return ResourceSchema.parse(parsed)
    } catch {
      return null
    }
  }

  return null
}

export function loadResourcesByType(packDir: string, type: string): Resource[] {
  const resourcesDir = join(packDir, 'resources', type)
  let resourceFiles: string[]
  try {
    resourceFiles = readdirSync(resourcesDir).filter(f => f.endsWith('.json'))
  } catch {
    return []
  }

  const results: Resource[] = []
  for (const file of resourceFiles) {
    try {
      const raw = readFileSync(join(resourcesDir, file), 'utf-8')
      const parsed = JSON.parse(raw)
      results.push(ResourceSchema.parse(parsed))
    } catch {
      // Skip invalid resource files
    }
  }

  return results
}

export function discoverResourceIds(packDir: string): string[] {
  const resourcesDir = join(packDir, 'resources')
  let typeDirs: string[]
  try {
    typeDirs = readdirSync(resourcesDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
  } catch {
    return []
  }

  const ids: string[] = []
  for (const type of typeDirs) {
    const typeDir = join(resourcesDir, type)
    let files: string[]
    try {
      files = readdirSync(typeDir).filter(f => f.endsWith('.json'))
    } catch {
      continue
    }

    for (const file of files) {
      if (file.endsWith('.json')) {
        ids.push(file.slice(0, -5))
      }
    }
  }

  ids.sort((a, b) => a.localeCompare(b))
  return ids
}

export function findResourceById(contentDir: string, resourceId: string): { pack: ListPacksResult; resource: Resource } | null {
  const packs = discoverPacks(contentDir)

  for (const pack of packs) {
    const resource = loadResource(join(contentDir, pack.packId), resourceId)
    if (resource !== null) {
      return { pack, resource }
    }
  }

  return null
}

export function loadResourcesInPack(packDir: string): Resource[] {
  const resourcesDir = join(packDir, 'resources')
  let typeDirs: string[]
  try {
    typeDirs = readdirSync(resourcesDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
  } catch {
    return []
  }

  const results: Resource[] = []
  for (const type of typeDirs) {
    const typeDir = join(resourcesDir, type)
    let resourceFiles: string[]
    try {
      resourceFiles = readdirSync(typeDir).filter(f => f.endsWith('.json'))
    } catch {
      continue
    }

    for (const file of resourceFiles) {
      try {
        const raw = readFileSync(join(typeDir, file), 'utf-8')
        const parsed = JSON.parse(raw)
        results.push(ResourceSchema.parse(parsed))
      } catch {
        // Skip invalid resource files
      }
    }
  }

  return results
}
