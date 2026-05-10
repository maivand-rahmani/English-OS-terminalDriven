import { existsSync, readFileSync, writeFileSync, renameSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { z } from 'zod'
import type { ContentRegistry, RegistrySnapshot } from './registry.js'
import type { CefrLevel, SkillTrack } from '../schemas/common.js'

// ── Registry file schema ──

const PackEntrySchema = z.object({
  packId: z.string(),
  name: z.string(),
  version: z.string(),
  levels: z.array(z.string()),
  tracks: z.array(z.string()),
  lessonCount: z.number().int().min(0),
})

const RegistryFileSchema = z.object({
  version: z.number().int().positive(),
  builtAt: z.string(),
  contentDir: z.string(),
  packs: z.array(PackEntrySchema),
  lessonIds: z.array(z.string()),
  lessonCount: z.number().int().min(0),
})

type RegistryFile = z.infer<typeof RegistryFileSchema>

// ── Public types ──

export interface PackRegistryEntry {
  packId: string
  name: string
  version: string
  levels: string[]
  tracks: string[]
  lessonCount: number
}

export interface PackRegistryData {
  version: number
  builtAt: string
  contentDir: string
  packs: PackRegistryEntry[]
  lessonCount: number
}

// ── Default cache file path ──

export function getRegistryPath(dataDir: string): string {
  return resolve(dataDir, 'registry.json')
}

// ── Read cached registry ──

export function loadRegistryFromCache(dataDir: string): PackRegistryData | null {
  const path = getRegistryPath(dataDir)
  if (!existsSync(path)) return null

  try {
    const raw = readFileSync(path, 'utf-8')
    const parsed = JSON.parse(raw)
    const validated = RegistryFileSchema.parse(parsed)
    return {
      version: validated.version,
      builtAt: validated.builtAt,
      contentDir: validated.contentDir,
      packs: validated.packs.map(p => ({
        packId: p.packId,
        name: p.name,
        version: p.version,
        levels: p.levels,
        tracks: p.tracks,
        lessonCount: p.lessonCount,
      })),
      lessonCount: validated.lessonCount,
    }
  } catch {
    return null
  }
}

// ── Write registry cache ──

export function saveRegistryToCache(dataDir: string, registry: ContentRegistry): void {
  const snapshot = registry.toSnapshot()
  const path = getRegistryPath(dataDir)
  const tmpPath = path + '.tmp'

  const data: RegistryFile = {
    version: snapshot.version,
    builtAt: snapshot.builtAt,
    contentDir: snapshot.contentDir,
    packs: snapshot.packs.map(p => ({
      packId: p.packId,
      name: p.name,
      version: p.version,
      levels: p.levels,
      tracks: p.tracks,
      lessonCount: p.lessonCount,
    })),
    lessonIds: snapshot.lessonIds,
    lessonCount: snapshot.lessonCount,
  }

  // Atomic write
  writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8')
  renameSync(tmpPath, path)
}

// ── Check if cached registry is stale ──

export function isRegistryStale(dataDir: string, contentDir: string): boolean {
  const cached = loadRegistryFromCache(dataDir)
  if (!cached) return true

  if (cached.contentDir !== contentDir) return true

  // Check if any pack directory has been modified since cache was built
  const cacheTime = new Date(cached.builtAt).getTime()
  if (isNaN(cacheTime)) return true

  if (!existsSync(contentDir)) return true

  const packDirs = readdirSafe(contentDir)
  for (const packId of packDirs) {
    const packDir = join(contentDir, packId)
    const manifestPath = join(packDir, 'manifest.json')
    if (!existsSync(manifestPath)) continue
    try {
      const mtimeMs = statSyncSafe(manifestPath)
      // statSync.mtimeMs has sub-millisecond precision; cache time is
      // stored as ISO string with only whole-millisecond precision.
      // Truncate to keep the comparison fair.
      const mtime = mtimeMs !== null ? Math.floor(mtimeMs) : null
      if (mtime !== null && mtime > cacheTime) return true
    } catch {
      return true
    }
  }

  // Check if a pack was removed
  const cachedPackIds = new Set(cached.packs.map(p => p.packId))
  for (const packId of packDirs) {
    cachedPackIds.delete(packId)
  }
  if (cachedPackIds.size > 0) return true

  return false
}

// ── Helpers ──

function readdirSafe(dir: string): string[] {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  } catch {
    return []
  }
}

function statSyncSafe(path: string): number | null {
  try {
    return statSync(path).mtimeMs
  } catch {
    return null
  }
}
