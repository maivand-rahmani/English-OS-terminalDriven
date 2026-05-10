import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { existsSync, readFileSync, rmSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const tmpDir = join(tmpdir(), 'eng-author-generator-test')

// Dynamic imports since modules may not exist at test discovery time
async function getModule() {
  return await import('../../src/core/authoring/lessonGenerator.js')
}

describe('generateLessonTemplate', () => {
  it('generates a grammar lesson with correct structure', async () => {
    const mod = await getModule()
    const lesson = mod.generateLessonTemplate({
      track: 'grammar',
      level: 'B1',
      concept: 'grammar/b1/present-perfect',
      title: 'Present Perfect',
      templateStyle: 'standard',
    })

    expect(lesson.id).toBe('b1-grammar-present-perfect')
    expect(lesson.track).toBe('grammar')
    expect(lesson.level).toBe('B1')
    expect(lesson.concepts).toContain('grammar/b1/present-perfect')
    expect(lesson.explanation).toBeTruthy()
    expect(lesson.exercises.length).toBeGreaterThanOrEqual(3)
    expect(lesson.checklist).toBeTruthy()
    expect(lesson.checklist!.length).toBeGreaterThanOrEqual(2)
  })

  it('generates different styles with different lengths', async () => {
    const mod = await getModule()
    const minimal = mod.generateLessonTemplate({ track: 'grammar', level: 'A2', concept: 'grammar/a2/basics', templateStyle: 'minimal' })
    const comprehensive = mod.generateLessonTemplate({ track: 'grammar', level: 'B2', concept: 'grammar/b2/reported-speech', templateStyle: 'comprehensive' })

    expect(comprehensive.exercises.length).toBeGreaterThan(minimal.exercises.length)
    expect(comprehensive.estimatedMinutes).toBeGreaterThan(minimal.estimatedMinutes!)
  })

  it('generates different exercise types per track', async () => {
    const mod = await getModule()
    const speaking = mod.generateLessonTemplate({ track: 'speaking', level: 'B1', concept: 'speaking/b1/daily-routines', templateStyle: 'standard' })
    const grammar = mod.generateLessonTemplate({ track: 'grammar', level: 'B1', concept: 'grammar/b1/present-perfect', templateStyle: 'standard' })

    const speakingTypes = new Set(speaking.exercises.map((e: { type: string }) => e.type))
    const grammarTypes = new Set(grammar.exercises.map((e: { type: string }) => e.type))

    expect(speakingTypes.has('shadowing') || speakingTypes.has('monologue')).toBe(true)
    expect(grammarTypes.has('fill-blank') || grammarTypes.has('multiple-choice')).toBe(true)
  })
})

describe('saveLessonFile', () => {
  beforeEach(() => {
    if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true })
  })

  it('writes lesson JSON to the correct path', async () => {
    const mod = await getModule()
    const lesson = mod.generateLessonTemplate({ track: 'grammar', level: 'B1', concept: 'grammar/b1/present-perfect', templateStyle: 'standard' })
    const filePath = mod.saveLessonFile(lesson, tmpDir)

    expect(existsSync(filePath)).toBe(true)
    const saved = JSON.parse(readFileSync(filePath, 'utf-8'))
    expect(saved.id).toBe(lesson.id)
  })
})

describe('previewLesson', () => {
  it('returns formatted text', async () => {
    const mod = await getModule()
    const lesson = mod.generateLessonTemplate({ track: 'grammar', level: 'B1', concept: 'grammar/b1/present-perfect', templateStyle: 'standard' })
    const preview = mod.previewLesson(lesson)

    expect(preview).toContain(lesson.title!)
    expect(preview).toContain(lesson.level)
    expect(preview).toContain(lesson.track)
    expect(preview).toContain(lesson.explanation!.english)
  })
})
