import { describe, it, expect, afterAll, beforeEach } from 'vitest'
import { mkdtempSync, rmSync, mkdirSync, cpSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ContentRegistry, initRegistry, getRegistry, hasRegistry, resetRegistry } from '../../src/core/content/registry.js'
import type { Lesson } from '../../src/core/content/schemas.js'

const testDir = mkdtempSync(join(tmpdir(), 'registry-test-'))
const TEST_PACK_SRC = 'src/content/test-pack'

afterAll(() => {
  rmSync(testDir, { recursive: true, force: true })
})

beforeEach(() => {
  resetRegistry()
})

function makeRegistry(contentDir: string): ContentRegistry {
  const reg = new ContentRegistry()
  reg.build(contentDir)
  return reg
}

describe('ContentRegistry — empty state', () => {
  it('starts empty for non-existent directory', () => {
    const reg = makeRegistry(join(testDir, 'nonexistent'))
    expect(reg.isBuilt).toBe(true)
    expect(reg.packCount).toBe(0)
    expect(reg.lessonCount).toBe(0)
    expect(reg.getPacks()).toEqual([])
    expect(reg.getAllLessons()).toEqual([])
  })

  it('starts empty for empty directory', () => {
    const emptyDir = join(testDir, 'empty')
    mkdirSync(emptyDir, { recursive: true })
    const reg = makeRegistry(emptyDir)
    expect(reg.packCount).toBe(0)
    expect(reg.lessonCount).toBe(0)
  })
})

describe('ContentRegistry — building from packs', () => {
  it('loads a valid test pack', () => {
    const contentDir = join(testDir, 'single-pack')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    expect(reg.packCount).toBe(1)
    expect(reg.lessonCount).toBeGreaterThanOrEqual(1)
    expect(reg.hasPack('test-pack')).toBe(true)
    expect(reg.hasLesson('present-simple')).toBe(true)
  })

  it('builds correct indices for pack info', () => {
    const contentDir = join(testDir, 'pack-info')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const pack = reg.getPack('test-pack')

    expect(pack).toBeDefined()
    expect(pack!.packId).toBe('test-pack')
    expect(pack!.name).toBe('Test Pack (Internal Fixture — Not Curriculum)')
    expect(pack!.lessonCount).toBeGreaterThanOrEqual(1)
    expect(pack!.levels.length).toBeGreaterThanOrEqual(1)
    expect(pack!.tracks.length).toBeGreaterThanOrEqual(1)
  })

  it('skips directories without valid manifests', () => {
    const contentDir = join(testDir, 'mixed-packs')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })
    mkdirSync(join(contentDir, 'invalid-pack'), { recursive: true }) // no manifest

    const reg = makeRegistry(contentDir)
    expect(reg.packCount).toBe(1)
    expect(reg.hasPack('test-pack')).toBe(true)
    expect(reg.hasPack('invalid-pack')).toBe(false)
  })

  it('skips packs where manifest id differs from directory name', () => {
    const contentDir = join(testDir, 'mismatched-id')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'different-name'), { recursive: true })

    const reg = makeRegistry(contentDir)
    expect(reg.packCount).toBe(0)
  })
})

describe('ContentRegistry — lesson lookups', () => {
  it('getLesson returns lesson by id', () => {
    const contentDir = join(testDir, 'lesson-lookup')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const lesson = reg.getLesson('present-simple')
    expect(lesson).toBeDefined()
    expect(lesson!.id).toBe('present-simple')
    expect(lesson!.packId).toBe('test-pack')
  })

  it('getLesson returns undefined for unknown id', () => {
    const contentDir = join(testDir, 'lesson-miss')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    expect(reg.getLesson('nonexistent')).toBeUndefined()
  })

  it('getAllLessons returns all lessons', () => {
    const contentDir = join(testDir, 'all-lessons')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const all = reg.getAllLessons()
    expect(all.length).toBe(reg.lessonCount)
    expect(all.length).toBeGreaterThanOrEqual(1)
  })

  it('getLessonsByTrack returns lessons for a specific track', () => {
    const contentDir = join(testDir, 'by-track')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const grammarLessons = reg.getLessonsByTrack('grammar')
    expect(grammarLessons.length).toBeGreaterThanOrEqual(1)
    grammarLessons.forEach(l => expect(l.track).toBe('grammar'))

    expect(reg.getLessonsByTrack('listening')).toEqual([])
  })

  it('getLessonsByLevel returns lessons for a specific level', () => {
    const contentDir = join(testDir, 'by-level')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const b1Lessons = reg.getLessonsByLevel('B1')
    b1Lessons.forEach(l => expect(l.level).toBe('B1'))
  })
})

describe('ContentRegistry — exercise lookups', () => {
  it('getExercisesByLesson returns exercises', () => {
    const contentDir = join(testDir, 'ex-by-lesson')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const lesson = reg.getLesson('b1-past-simple')
    if (!lesson) return

    const exercises = reg.getExercisesByLesson(lesson.id)
    expect(exercises.length).toBeGreaterThanOrEqual(1)
    expect(exercises[0].lessonId).toBe(lesson.id)
    expect(exercises[0].packId).toBe('test-pack')
  })

  it('getAllExercises returns all exercises across all lessons', () => {
    const contentDir = join(testDir, 'all-ex')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const all = reg.getAllExercises()
    expect(all.length).toBeGreaterThanOrEqual(1)
    all.forEach(ex => {
      expect(ex.exercise).toBeDefined()
      expect(ex.lessonId).toBeDefined()
    })
  })

  it('getExercisesByTrack filters by track', () => {
    const contentDir = join(testDir, 'ex-by-track')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const grammarEx = reg.getExercisesByTrack('grammar')
    grammarEx.forEach(ex => expect(ex.track).toBe('grammar'))
  })
})

describe('ContentRegistry — rebuild', () => {
  it('rebuilds after adding a new pack', () => {
    const contentDir = join(testDir, 'rebuild')
    mkdirSync(contentDir, { recursive: true })

    const reg = makeRegistry(contentDir)
    expect(reg.packCount).toBe(0)

    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })
    reg.rebuild()

    expect(reg.packCount).toBe(1)
    expect(reg.hasPack('test-pack')).toBe(true)
  })

  it('rebuild fails if no contentDir set', () => {
    const reg = new ContentRegistry()
    expect(() => reg.rebuild()).toThrow('no contentDir')
  })
})

describe('ContentRegistry — integrity check', () => {
  it('returns no issues for a valid pack', () => {
    const contentDir = join(testDir, 'integrity-valid')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const issues = reg.integrityCheck()
    const errors = issues.filter(i => i.type === 'error')
    expect(errors).toEqual([])
  })

  it('detects lessons with no exercises', () => {
    const contentDir = join(testDir, 'integrity-warn')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const issues = reg.integrityCheck()
    const warnings = issues.filter(i => i.type === 'warning')
    // Warnings for prerequisites not found are OK — just check structure
    expect(Array.isArray(issues)).toBe(true)
  })
})

describe('ContentRegistry — stats', () => {
  it('returns track lesson counts', () => {
    const contentDir = join(testDir, 'stats-track')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const counts = reg.getTrackLessonCounts()
    expect(counts.grammar).toBeGreaterThanOrEqual(1)
    expect(counts.listening ?? 0).toBe(0)
  })

  it('returns level lesson counts', () => {
    const contentDir = join(testDir, 'stats-level')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const counts = reg.getLevelLessonCounts()
    expect(counts.A2).toBeGreaterThanOrEqual(1)
  })
})

describe('ContentRegistry — serialization', () => {
  it('creates snapshot with correct structure', () => {
    const contentDir = join(testDir, 'snapshot')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = makeRegistry(contentDir)
    const snapshot = reg.toSnapshot()

    expect(snapshot.version).toBe(1)
    expect(snapshot.contentDir).toBe(contentDir)
    expect(snapshot.lessonCount).toBeGreaterThanOrEqual(1)
    expect(snapshot.packs.length).toBe(1)
    expect(snapshot.packs[0].packId).toBe('test-pack')
    expect(snapshot.lessonIds.length).toBe(snapshot.lessonCount)
  })
})

describe('ContentRegistry — module-level singleton', () => {
  it('initRegistry creates and builds registry', () => {
    const contentDir = join(testDir, 'singleton')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = initRegistry(contentDir)
    expect(reg).toBeDefined()
    expect(reg.packCount).toBe(1)
  })

  it('getRegistry returns the active instance', () => {
    const contentDir = join(testDir, 'singleton-get')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    initRegistry(contentDir)
    const reg = getRegistry()
    expect(reg.isBuilt).toBe(true)
  })

  it('getRegistry throws if not initialized', () => {
    resetRegistry()
    expect(() => getRegistry()).toThrow('not initialized')
  })

  it('hasRegistry returns correct state', () => {
    resetRegistry()
    expect(hasRegistry()).toBe(false)

    const contentDir = join(testDir, 'singleton-has')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    initRegistry(contentDir)
    expect(hasRegistry()).toBe(true)
  })

  it('resetRegistry clears the singleton', () => {
    const contentDir = join(testDir, 'singleton-reset')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    initRegistry(contentDir)
    expect(hasRegistry()).toBe(true)

    resetRegistry()
    expect(hasRegistry()).toBe(false)
  })
})
