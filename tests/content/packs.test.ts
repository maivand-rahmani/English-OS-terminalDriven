import { describe, it, expect, afterAll } from 'vitest'
import { mkdtempSync, rmSync, mkdirSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverPacks, loadManifest, loadLesson, findLessonById } from '../../src/core/content/packs.js'

const testDir = mkdtempSync(join(tmpdir(), 'packs-test-'))

afterAll(() => {
  rmSync(testDir, { recursive: true, force: true })
})

describe('discoverPacks', () => {
  it('returns empty array for empty directory', () => {
    const emptyDir = join(testDir, 'empty-content')
    mkdirSync(emptyDir, { recursive: true })
    const packs = discoverPacks(emptyDir)
    expect(packs).toEqual([])
  })

  it('discovers valid pack with correct metadata', () => {
    const contentDir = join(testDir, 'content-valid')
    mkdirSync(contentDir, { recursive: true })
    cpSync('src/content/test-pack', join(contentDir, 'test-pack'), { recursive: true })
    const packs = discoverPacks(contentDir)
    expect(packs.length).toBe(1)
    expect(packs[0].packId).toBe('test-pack')
    expect(packs[0].lessonCount).toBe(2)
  })

  it('skips invalid directories gracefully', () => {
    const contentDir = join(testDir, 'content-mixed')
    mkdirSync(contentDir, { recursive: true })
    cpSync('src/content/test-pack', join(contentDir, 'test-pack'), { recursive: true })
    mkdirSync(join(contentDir, 'invalid-pack'), { recursive: true })
    const packs = discoverPacks(contentDir)
    expect(packs.length).toBe(1)
    expect(packs[0].packId).toBe('test-pack')
  })
})

describe('loadManifest', () => {
  it('loads manifest with all required fields', () => {
    const packDir = join(testDir, 'manifest-test')
    mkdirSync(packDir, { recursive: true })
    cpSync('src/content/test-pack', packDir, { recursive: true })
    const manifest = loadManifest(packDir)
    expect(manifest.name).toBe('Test Pack (Internal Fixture — Not Curriculum)')
    expect(manifest.id).toBe('test-pack')
    expect(manifest.version).toBe('1.0.0')
    expect(manifest.levels).toContain('A2')
    expect(manifest.levels).toContain('B1')
    expect(manifest.tracks).toContain('grammar')
    expect(manifest.tracks).toContain('speaking')
  })
})

describe('loadLesson', () => {
  it('loads lesson by ID with correct data', () => {
    const packDir = join(testDir, 'lesson-test')
    mkdirSync(packDir, { recursive: true })
    cpSync('src/content/test-pack', packDir, { recursive: true })
    const lesson = loadLesson(packDir, 'present-simple')
    expect(lesson).not.toBeNull()
    expect(lesson?.title).toBe('Present Simple')
    expect(lesson?.track).toBe('grammar')
  })

  it('returns null for missing lesson ID', () => {
    const packDir = join(testDir, 'lesson-missing-test')
    mkdirSync(packDir, { recursive: true })
    cpSync('src/content/test-pack', packDir, { recursive: true })
    const lesson = loadLesson(packDir, 'nonexistent')
    expect(lesson).toBeNull()
  })
})

describe('findLessonById', () => {
  it('searches across packs and returns pack and lesson', () => {
    const contentDir = join(testDir, 'find-lesson-test')
    mkdirSync(contentDir, { recursive: true })
    cpSync('src/content/test-pack', join(contentDir, 'test-pack'), { recursive: true })
    const result = findLessonById(contentDir, 'present-simple')
    expect(result).not.toBeNull()
    expect(result?.pack.packId).toBe('test-pack')
    expect(result?.lesson.id).toBe('present-simple')
  })
})
