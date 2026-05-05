import { describe, it, expect, afterAll } from 'vitest'
import { mkdtempSync, existsSync, rmSync, writeFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readJSON, writeJSON, ensureFile } from '../../src/core/storage/jsonStore.js'
import { ConfigSchema } from '../../src/core/schemas/config.js'
import { defaultConfig } from '../../src/core/storage/defaults.js'

const testDir = mkdtempSync(join(tmpdir(), 'jsonstore-test-'))
const defaults = defaultConfig()

afterAll(() => {
  rmSync(testDir, { recursive: true, force: true })
})

describe('readJSON', () => {
  it('reads valid file and returns data', async () => {
    const fp = join(testDir, 'valid.json')
    await writeJSON(fp, defaults, ConfigSchema)
    const data = await readJSON(fp, ConfigSchema, defaults)
    expect(data.dailyGoalMinutes).toBe(120)
    expect(data.ai.enabled).toBe(true)
  })

  it('returns defaults for missing file and creates file', async () => {
    const fp = join(testDir, 'missing.json')
    expect(existsSync(fp)).toBe(false)
    const data = await readJSON(fp, ConfigSchema, defaults)
    expect(data).toEqual(defaults)
    expect(existsSync(fp)).toBe(true)
  })

  it('creates .bak-YYYY-MM-DD backup for corrupted JSON and returns defaults', async () => {
    const fp = join(testDir, 'corrupted.json')
    writeFileSync(fp, '{broken', 'utf-8')
    const data = await readJSON(fp, ConfigSchema, defaults)
    expect(data).toEqual(defaults)

    const files = readdirSync(testDir)
    const backups = files.filter((f) => f.startsWith('corrupted.json.bak-'))
    expect(backups.length).toBe(1)
  })

  it('creates backup for schema-invalid data and returns defaults', async () => {
    const fp = join(testDir, 'invalid-schema.json')
    writeFileSync(fp, JSON.stringify({ dailyGoalMinutes: 0 }), 'utf-8')
    const data = await readJSON(fp, ConfigSchema, defaults)
    expect(data).toEqual(defaults)

    const files = readdirSync(testDir)
    const backups = files.filter((f) => f.startsWith('invalid-schema.json.bak-'))
    expect(backups.length).toBe(1)
  })
})

describe('writeJSON', () => {
  it('writeJSON + readJSON round-trips correctly', async () => {
    const fp = join(testDir, 'roundtrip.json')
    const custom = { ...defaults, dailyGoalMinutes: 60 }
    await writeJSON(fp, custom, ConfigSchema)
    const data = await readJSON(fp, ConfigSchema, defaults)
    expect(data.dailyGoalMinutes).toBe(60)
  })

  it('writeJSON is atomic — no .tmp file left after successful write', async () => {
    const fp = join(testDir, 'atomic.json')
    await writeJSON(fp, defaults, ConfigSchema)
    expect(existsSync(`${fp}.tmp`)).toBe(false)
  })
})

describe('ensureFile', () => {
  it('creates file when missing', async () => {
    const fp = join(testDir, 'ensure-new.json')
    expect(existsSync(fp)).toBe(false)
    await ensureFile(fp, defaults, ConfigSchema)
    expect(existsSync(fp)).toBe(true)
  })

  it('does not overwrite existing file', async () => {
    const fp = join(testDir, 'ensure-existing.json')
    const modified = { ...defaults, dailyGoalMinutes: 30 }
    await writeJSON(fp, modified, ConfigSchema)
    await ensureFile(fp, defaults, ConfigSchema)
    const data = await readJSON(fp, ConfigSchema, defaults)
    expect(data.dailyGoalMinutes).toBe(30)
  })
})
