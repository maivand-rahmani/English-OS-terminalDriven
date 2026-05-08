import { describe, it, expect, afterAll, beforeEach } from 'vitest'
import { mkdtempSync, rmSync, mkdirSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ContentRegistry } from '../../src/core/content/registry.js'
import {
  getRegistryPath,
  loadRegistryFromCache,
  saveRegistryToCache,
  isRegistryStale,
} from '../../src/core/content/packRegistry.js'

const testDir = mkdtempSync(join(tmpdir(), 'packRegistry-test-'))
const TEST_PACK_SRC = 'src/content/test-pack'

afterAll(() => {
  rmSync(testDir, { recursive: true, force: true })
})

describe('PackRegistry — cache file path', () => {
  it('returns correct path for data directory', () => {
    const path = getRegistryPath(testDir)
    expect(path).toBe(join(testDir, 'registry.json'))
  })
})

describe('PackRegistry — save and load', () => {
  it('saves registry to cache file', () => {
    const contentDir = join(testDir, 'save-test')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = new ContentRegistry()
    reg.build(contentDir)

    saveRegistryToCache(testDir, reg)

    const path = getRegistryPath(testDir)
    const { existsSync } = require('node:fs')
    expect(existsSync(path)).toBe(true)
  })

  it('loads cached registry correctly', () => {
    const contentDir = join(testDir, 'load-test')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = new ContentRegistry()
    reg.build(contentDir)
    saveRegistryToCache(testDir, reg)

    const cached = loadRegistryFromCache(testDir)
    expect(cached).not.toBeNull()
    expect(cached!.version).toBe(1)
    expect(cached!.packs.length).toBe(1)
    expect(cached!.packs[0].packId).toBe('test-pack')
    expect(cached!.lessonCount).toBeGreaterThanOrEqual(1)
  })

  it('loadRegistryFromCache returns null when no cache exists', () => {
    const emptyDir = join(testDir, 'no-cache')
    mkdirSync(emptyDir, { recursive: true })

    const cached = loadRegistryFromCache(emptyDir)
    expect(cached).toBeNull()
  })

  it('loadRegistryFromCache returns null for corrupted cache', () => {
    const corruptedDir = join(testDir, 'corrupted-cache')
    mkdirSync(corruptedDir, { recursive: true })

    const { writeFileSync } = require('node:fs')
    writeFileSync(join(corruptedDir, 'registry.json'), '{ invalid json', 'utf-8')

    const cached = loadRegistryFromCache(corruptedDir)
    expect(cached).toBeNull()
  })
})

describe('PackRegistry — staleness check', () => {
  it('returns stale when no cache exists', () => {
    const emptyDir = join(testDir, 'stale-empty')
    mkdirSync(emptyDir, { recursive: true })
    const contentDir = join(emptyDir, 'content')
    mkdirSync(contentDir, { recursive: true })

    expect(isRegistryStale(emptyDir, contentDir)).toBe(true)
  })

  it('returns not stale when cache matches content', () => {
    const dir = join(testDir, 'stale-fresh')
    mkdirSync(dir, { recursive: true })
    const contentDir = join(dir, 'content')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = new ContentRegistry()
    reg.build(contentDir)
    saveRegistryToCache(dir, reg)

    expect(isRegistryStale(dir, contentDir)).toBe(false)
  })

  it('returns stale when contentDir differs', () => {
    const dir = join(testDir, 'stale-diffdir')
    mkdirSync(dir, { recursive: true })
    const contentDir = join(dir, 'content')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = new ContentRegistry()
    reg.build(contentDir)
    saveRegistryToCache(dir, reg)

    expect(isRegistryStale(dir, join(testDir, 'other-content'))).toBe(true)
  })

  it('returns stale when content directory is missing', () => {
    const dir = join(testDir, 'stale-missing')
    mkdirSync(dir, { recursive: true })
    const contentDir = join(dir, 'content')
    mkdirSync(contentDir, { recursive: true })
    cpSync(TEST_PACK_SRC, join(contentDir, 'test-pack'), { recursive: true })

    const reg = new ContentRegistry()
    reg.build(contentDir)
    saveRegistryToCache(dir, reg)

    expect(isRegistryStale(dir, join(dir, 'gone'))).toBe(true)
  })
})
