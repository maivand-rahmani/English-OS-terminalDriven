import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { existsSync, writeFileSync, mkdirSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

import { validateLessonFile, editLessonField, addExercise, validateManifestFile } from '../../src/core/authoring/schemaEditor.js'

const tmpDir = join(tmpdir(), 'eng-author-schema-test')

const validLesson = {
  id: 'b1-present-perfect',
  title: 'Present Perfect',
  level: 'B1',
  track: 'grammar',
  concepts: ['grammar/b1/present-perfect'],
  tags: ['grammar', 'b1', 'present-perfect'],
  resources: [],
  prerequisites: [],
  estimatedMinutes: 25,
  explanation: { english: 'The present perfect connects past actions to the present.' },
  examples: [{ english: 'I have visited London.' }, { english: 'She has eaten lunch.' }],
  exercises: [
    { id: 'ex-1', type: 'fill-blank', prompt: 'She ___ (visit) Paris.', answer: 'has visited', explanation: 'has + past participle' },
  ],
  checklist: [
    { id: 'chk-1', label: 'Understand form', required: true },
    { id: 'chk-2', label: 'Practice usage', required: true },
  ],
}

const invalidLesson = {
  id: 'bad',
  level: 'invalid',
}

describe('validateLessonFile', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true })
  })

  it('returns valid for a correct lesson file', () => {
    const fp = join(tmpDir, 'lesson.json')
    writeFileSync(fp, JSON.stringify(validLesson), 'utf-8')
    const result = validateLessonFile(fp)
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('returns errors for missing file', () => {
    const result = validateLessonFile('/nonexistent/file.json')
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('returns errors for invalid JSON', () => {
    const fp = join(tmpDir, 'bad.json')
    writeFileSync(fp, 'not json', 'utf-8')
    const result = validateLessonFile(fp)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('returns errors for schema violations', () => {
    const fp = join(tmpDir, 'invalid.json')
    writeFileSync(fp, JSON.stringify(invalidLesson), 'utf-8')
    const result = validateLessonFile(fp)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('returns warnings for missing optional fields', () => {
    const minimal = {
      ...validLesson,
      explanation: { english: '' },
      examples: [],
      exercises: [],
      checklist: [],
      tags: [],
    }
    const fp = join(tmpDir, 'minimal.json')
    writeFileSync(fp, JSON.stringify(minimal), 'utf-8')
    const result = validateLessonFile(fp)
    expect(result.valid).toBe(true)
    expect(result.warnings.length).toBeGreaterThan(0)
  })
})

describe('editLessonField', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true })
  })

  it('edits a top-level field and writes back', () => {
    const fp = join(tmpDir, 'lesson.json')
    writeFileSync(fp, JSON.stringify(validLesson), 'utf-8')
    const result = editLessonField(fp, 'title', 'Updated Title')
    expect(result.success).toBe(true)
    expect(result.changes).toHaveLength(1)
    expect(result.changes[0].oldValue).toBe('Present Perfect')
    expect(result.changes[0].newValue).toBe('Updated Title')

    const saved = JSON.parse(readFileSync(fp, 'utf-8'))
    expect(saved.title).toBe('Updated Title')
  })

  it('reverts invalid edits', () => {
    const fp = join(tmpDir, 'lesson.json')
    writeFileSync(fp, JSON.stringify(validLesson), 'utf-8')
    const result = editLessonField(fp, 'level', 'invalid-level')
    expect(result.success).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)

    const saved = JSON.parse(readFileSync(fp, 'utf-8'))
    expect(saved.level).toBe('B1')
  })

  it('returns error for missing file', () => {
    const result = editLessonField('/nonexistent.json', 'title', 'test')
    expect(result.success).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

describe('addExercise', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true })
  })

  it('adds an exercise to a lesson file', () => {
    const fp = join(tmpDir, 'lesson.json')
    writeFileSync(fp, JSON.stringify(validLesson), 'utf-8')
    const newExercise = { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose the correct form:', answer: 'has gone', explanation: 'has + past participle' }
    const result = addExercise(fp, newExercise)
    expect(result.success).toBe(true)

    const saved = JSON.parse(readFileSync(fp, 'utf-8'))
    expect(saved.exercises).toHaveLength(2)
    expect(saved.exercises[1].id).toBe('ex-2')
  })
})

describe('validateManifestFile', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true })
  })

  it('returns valid for a correct manifest', () => {
    const manifest = {
      id: 'test-pack',
      name: 'Test Pack',
      version: '1.0.0',
      levels: ['B1'],
      tracks: ['grammar'],
      description: 'A test pack',
      lessonCount: 5,
      minAppVersion: '1.0.0',
      createdAt: '2026-01-01',
      updatedAt: '2026-05-01',
    }
    const fp = join(tmpDir, 'manifest.json')
    writeFileSync(fp, JSON.stringify(manifest), 'utf-8')
    const result = validateManifestFile(fp)
    expect(result.valid).toBe(true)
  })

  it('returns errors for missing fields', () => {
    const fp = join(tmpDir, 'manifest.json')
    writeFileSync(fp, JSON.stringify({ id: 'test' }), 'utf-8')
    const result = validateManifestFile(fp)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})
