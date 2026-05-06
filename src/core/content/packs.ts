import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ContentPackManifestSchema, LessonSchema } from './schemas.js'
import type { ContentPackManifest, Lesson } from './schemas.js'

export interface ListPacksResult {
  packId: string
  name: string
  version: string
  levels: string[]
  tracks: string[]
  lessonCount: number
  description: string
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
    try {
      const raw = readFileSync(manifestPath, 'utf-8')
      const parsed = JSON.parse(raw)
      const manifest = ContentPackManifestSchema.parse(parsed)

      packs.push({
        packId: manifest.id,
        name: manifest.name,
        version: manifest.version,
        levels: manifest.levels,
        tracks: manifest.tracks,
        lessonCount: manifest.lessonCount,
        description: manifest.description,
      })
    } catch {
    }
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
