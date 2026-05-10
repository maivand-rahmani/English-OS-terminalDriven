import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { existsSync, writeFileSync, mkdirSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { scorePack } from '../../src/core/authoring/contentScoring.js'
import { checkPackHeuristics } from '../../src/core/authoring/educationalHeuristics.js'
import { analyzePackReadability } from '../../src/core/authoring/readability.js'
import { findDuplicateResources } from '../../src/core/authoring/duplicateDetection.js'
import type { Resource } from '../../src/core/content/schemas.js'

const tmpDir = join(tmpdir(), 'eng-author-pack-test')

const lessonGrammar = {
  id: 'b1-grammar-present-perfect',
  title: 'Present Perfect',
  level: 'B1' as const,
  track: 'grammar' as const,
  concepts: ['grammar/b1/present-perfect'],
  tags: ['grammar', 'b1', 'present-perfect'],
  resources: [],
  prerequisites: [],
  estimatedMinutes: 25,
  explanation: { english: 'The present perfect connects past actions to the present.' },
  examples: [{ english: 'I have visited London.' }, { english: 'She has eaten lunch.' }, { english: 'They have finished.' }],
  exercises: [
    { id: 'ex-1', type: 'fill-blank' as const, prompt: 'She ___ (visit) Paris.', answer: 'has visited' },
    { id: 'ex-2', type: 'multiple-choice' as const, prompt: 'Choose correctly.', answer: 'have been' },
    { id: 'ex-3', type: 'rewrite' as const, prompt: 'Rewrite this sentence.', answer: 'I have gone.' },
  ],
  checklist: [{ id: 'chk-1', label: 'Understand form', required: true }],
}

const lessonVocab = {
  id: 'a2-vocabulary-daily-routines',
  title: 'Daily Routines',
  level: 'A2' as const,
  track: 'vocabulary' as const,
  concepts: ['vocabulary/a2/daily-routines'],
  tags: ['vocabulary', 'a2', 'daily-routines'],
  resources: [],
  prerequisites: [],
  estimatedMinutes: 20,
  explanation: { english: 'Learn words for daily activities.' },
  examples: [{ english: 'I wake up at 7.' }, { english: 'I brush my teeth.' }],
  exercises: [
    { id: 'ex-1', type: 'fill-blank' as const, prompt: 'I ___ my teeth.', answer: 'brush' },
  ],
  checklist: [{ id: 'chk-1', label: 'Learn words', required: true }],
}

function writePack(packDir: string) {
  const manifest = {
    id: 'test-pack',
    name: 'Test Pack',
    version: '1.0.0',
    levels: ['B1', 'A2'],
    tracks: ['grammar', 'vocabulary'],
    description: 'Test pack for unit tests',
    lessonCount: 2,
    minAppVersion: '1.0.0',
    createdAt: '2026-01-01',
    updatedAt: '2026-05-01',
  }
  mkdirSync(join(packDir, 'lessons', 'grammar'), { recursive: true })
  mkdirSync(join(packDir, 'lessons', 'vocabulary'), { recursive: true })
  writeFileSync(join(packDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8')
  writeFileSync(join(packDir, 'lessons', 'grammar', 'b1-grammar-present-perfect.json'), JSON.stringify(lessonGrammar), 'utf-8')
  writeFileSync(join(packDir, 'lessons', 'vocabulary', 'a2-vocabulary-daily-routines.json'), JSON.stringify(lessonVocab), 'utf-8')
}

describe('scorePack', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
    writePack(tmpDir)
  })
  afterEach(() => rmSync(tmpDir, { recursive: true, force: true }))

  it('returns pack report with all lessons scored', () => {
    const report = scorePack(tmpDir)
    expect(report.packId).toBe('test-pack')
    expect(report.lessons).toHaveLength(2)
    expect(report.averageTotal).toBeGreaterThan(0)
    for (const ls of report.lessons) {
      expect(ls.lessonId).toBeTruthy()
      expect(ls.total).toBeGreaterThanOrEqual(0)
      expect(ls.maxTotal).toBeGreaterThan(0)
    }
  })

  it('returns average of all lesson totals', () => {
    const report = scorePack(tmpDir)
    const manualAvg = report.lessons.reduce((s, l) => s + l.total, 0) / report.lessons.length
    expect(report.averageTotal).toBe(manualAvg)
  })
})

describe('checkPackHeuristics', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
    writePack(tmpDir)
  })
  afterEach(() => rmSync(tmpDir, { recursive: true, force: true }))

  it('returns pack heuristic results with summary', () => {
    const result = checkPackHeuristics(tmpDir)
    expect(result.packId).toBe('test-pack')
    expect(result.lessons).toHaveLength(2)
    expect(result.summary.totalChecks).toBeGreaterThan(0)
    expect(result.summary.overallScore).toBeGreaterThanOrEqual(0)
    expect(result.summary.overallScore).toBeLessThanOrEqual(100)
  })

  it('returns per-lesson heuristic results', () => {
    const result = checkPackHeuristics(tmpDir)
    for (const lesson of result.lessons) {
      expect(lesson.lessonId).toBeTruthy()
      expect(Array.isArray(lesson.results)).toBe(true)
      expect(lesson.results.length).toBeGreaterThan(0)
      for (const check of lesson.results) {
        expect(check).toHaveProperty('id')
        expect(check).toHaveProperty('passed')
        expect(check).toHaveProperty('severity')
      }
    }
  })
})

describe('analyzePackReadability', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
    writePack(tmpDir)
  })
  afterEach(() => rmSync(tmpDir, { recursive: true, force: true }))

  it('returns pack readability report', () => {
    const report = analyzePackReadability(tmpDir)
    expect(report.packId).toBe('test-pack')
    expect(report.lessons).toHaveLength(2)
    expect(typeof report.packAverageIndex).toBe('number')
  })

  it('computes per-lesson readability scores', () => {
    const report = analyzePackReadability(tmpDir)
    for (const lesson of report.lessons) {
      expect(lesson.lessonId).toBeTruthy()
      expect(typeof lesson.averageIndex).toBe('number')
      expect(lesson.explanationScore).toBeTruthy()
      expect(lesson.explanationScore.readabilityIndex).toBeGreaterThan(0)
    }
  })
})

describe('findDuplicateResources', () => {
  it('finds resources with same URL', () => {
    const resources: Resource[] = [
      { id: 'vid-1', type: 'youtube', title: 'Grammar Lesson 1', url: 'https://youtube.com/watch?v=abc', level: 'B1', concepts: [] },
      { id: 'vid-2', type: 'youtube', title: 'Grammar Lesson 2', url: 'https://youtube.com/watch?v=abc', level: 'B1', concepts: [] },
    ]
    const results = findDuplicateResources(resources)
    expect(results.some(r => r.reason === 'same-url')).toBe(true)
  })

  it('finds resources with similar titles', () => {
    const resources: Resource[] = [
      { id: 'art-1', type: 'article', title: 'Present Perfect Explained Clearly', level: 'B1', concepts: [] },
      { id: 'art-2', type: 'article', title: 'Present Perfect Explained Clearly!', level: 'B1', concepts: [] },
    ]
    const results = findDuplicateResources(resources)
    expect(results.some(r => r.reason === 'similar-title')).toBe(true)
  })

  it('returns empty for unique resources', () => {
    const resources: Resource[] = [
      { id: 'vid-1', type: 'youtube', title: 'Grammar Video', url: 'https://youtube.com/watch?v=abc', level: 'B1', concepts: [] },
      { id: 'art-1', type: 'article', title: 'Vocabulary List', level: 'A2', concepts: [] },
    ]
    const results = findDuplicateResources(resources)
    expect(results).toHaveLength(0)
  })
})
