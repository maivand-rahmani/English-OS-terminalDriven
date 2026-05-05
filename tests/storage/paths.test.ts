import { describe, it, expect, afterAll } from 'vitest'
import { existsSync, rmSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { getDataDir } from '../../src/core/storage/paths.js'

const testDir = mkdtempSync(join(homedir(), '.english-os-paths-test-'))

afterAll(() => {
  if (existsSync(testDir)) rmSync(testDir, { recursive: true, force: true })
  const defaultDir = join(homedir(), '.english-os')
  if (existsSync(defaultDir)) rmSync(defaultDir, { recursive: true, force: true })
})

describe('getDataDir', () => {
  it('returns path containing .english-os by default', () => {
    const dir = getDataDir()
    expect(dir).toContain('.english-os')
    expect(dir).toBe(join(homedir(), '.english-os'))
  })

  it('supports custom path', () => {
    const custom = join(testDir, 'custom-data')
    const dir = getDataDir(custom)
    expect(dir).toBe(custom)
    expect(existsSync(custom)).toBe(true)
  })

  it('creates directory if missing', () => {
    const newDir = join(testDir, 'brand-new-dir')
    expect(existsSync(newDir)).toBe(false)
    const dir = getDataDir(newDir)
    expect(dir).toBe(newDir)
    expect(existsSync(newDir)).toBe(true)
  })

  it('resolves ~ to home directory', () => {
    const dir = getDataDir('~/english-os-test-resolve')
    expect(dir).toBe(join(homedir(), 'english-os-test-resolve'))
    expect(existsSync(dir)).toBe(true)
    rmSync(dir, { recursive: true, force: true })
  })
})
