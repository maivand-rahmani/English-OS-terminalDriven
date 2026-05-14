import { describe, it, expect, afterAll } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validatePack } from '../../src/core/content/validate.js'

function createValidLesson(id: string): Record<string, unknown> {
  return {
    id,
    title: 'Lesson',
    level: 'A2',
    track: 'grammar',
    estimatedMinutes: 10,
    tags: ['test'],
    prerequisites: [],
    explanation: { english: 'Explanation' },
    examples: [{ english: 'Example' }],
    checklist: [{ id: '1', label: 'Check', required: true }],
    exercises: [],
  }
}

describe('validatePack', () => {
  describe('test 1: Valid pack passes', () => {
    it('validates the fixture pack successfully', () => {
      const result = validatePack('src/content/test-pack')
      expect(result.valid).toBe(true)
      expect(result.errors.length).toBe(0)
      expect(result.stats?.lessonCount).toBe(2)
    })

    it('validates the master-pack foundation skeleton', () => {
      const result = validatePack('src/content/master-pack-foundation')
      expect(result.valid).toBe(true)
      expect(result.errors.length).toBe(0)
      expect(result.stats?.lessonCount).toBe(0)
    })

    it('validates the generated adaptive master pack', () => {
      const result = validatePack('src/content/master-pack')
      expect(result.valid).toBe(true)
      expect(result.errors.length).toBe(0)
      expect(result.stats?.lessonCount).toBe(74)
      expect(result.stats?.levels).toEqual(['A2', 'B1', 'B2', 'C1', 'C2'])
    })
  })

  describe('test 2: Missing manifest fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns error when manifest.json is missing', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(false)
      expect(result.errors.some(e => e.file === 'manifest.json' && e.message.includes('manifest.json'))).toBe(true)
    })
  })

  describe('test 3: Invalid manifest JSON fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))
    writeFileSync(join(dir, 'manifest.json'), '{broken')

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns error when manifest.json is invalid JSON', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(false)
      expect(result.errors.some(e => e.file === 'manifest.json' && e.message.includes('not valid JSON'))).toBe(true)
    })
  })

  describe('test 4: Schema-invalid manifest fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ id: 'test' }))

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns error when manifest.json fails schema validation', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })
  })

  describe('test 5: Invalid lesson JSON fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))
    const manifest = {
      id: 'test-pack',
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      author: 'test',
      license: 'MIT',
      levels: ['A2'],
      tracks: ['grammar'],
      lessonCount: 0,
      resourceCount: 0,
      minAppVersion: '1.0.0',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest))
    mkdirSync(join(dir, 'lessons', 'grammar'), { recursive: true })
    writeFileSync(join(dir, 'lessons', 'grammar', 'bad-lesson.json'), '{broken')

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns error when lesson file is invalid JSON', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(false)
      expect(result.errors.some(e => e.file.includes('bad-lesson.json'))).toBe(true)
    })
  })

  describe('test 6: Duplicate lesson IDs fail', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))
    const manifest = {
      id: 'test-pack',
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      author: 'test',
      license: 'MIT',
      levels: ['A2'],
      tracks: ['grammar'],
      lessonCount: 2,
      resourceCount: 0,
      minAppVersion: '1.0.0',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest))
    mkdirSync(join(dir, 'lessons', 'grammar'), { recursive: true })

    const lesson = createValidLesson('duplicate-id')
    writeFileSync(join(dir, 'lessons', 'grammar', 'lesson1.json'), JSON.stringify(lesson))
    writeFileSync(join(dir, 'lessons', 'grammar', 'lesson2.json'), JSON.stringify(lesson))

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns error when duplicate lesson IDs exist', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(false)
      expect(result.errors.some(e => e.message.includes('Duplicate lesson id'))).toBe(true)
    })
  })

  describe('test 7: No lessons directory = valid (with warning)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))
    const manifest = {
      id: 'test-pack',
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      levels: ['A2'],
      tracks: ['grammar'],
      lessonCount: 0,
      minAppVersion: '1.0.0',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest))

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns valid with warning when lessons directory is missing', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(true)
      expect(result.warnings.length).toBeGreaterThan(0)
      expect(result.stats?.lessonCount).toBe(0)
    })
  })

  describe('test 8: lessonCount mismatch warns', () => {
    const dir = mkdtempSync(join(tmpdir(), 'validate-test-'))
    const manifest = {
      id: 'test-pack',
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      levels: ['A2'],
      tracks: ['grammar'],
      lessonCount: 5,
      minAppVersion: '1.0.0',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest))
    mkdirSync(join(dir, 'lessons', 'grammar'), { recursive: true })

    const lesson = createValidLesson('lesson-1')
    writeFileSync(join(dir, 'lessons', 'grammar', 'lesson1.json'), JSON.stringify(lesson))

    afterAll(() => {
      rmSync(dir, { recursive: true, force: true })
    })

    it('returns warning when lessonCount does not match actual lessons', () => {
      const result = validatePack(dir)
      expect(result.valid).toBe(true)
      expect(result.warnings.some(w => w.message.includes('lessonCount'))).toBe(true)
    })
  })
})
