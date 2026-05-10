import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { ResourceSchema, ResourceTypeSchema, LessonSchema } from '../../src/core/content/schemas.js'

describe('ResourceTypeSchema', () => {
  it('accepts valid resource types', () => {
    const valid = ['youtube', 'article', 'podcast', 'audio', 'transcript', 'dialogue', 'pronunciation-sample']
    for (const type of valid) {
      expect(ResourceTypeSchema.safeParse(type).success).toBe(true)
    }
  })

  it('rejects invalid resource types', () => {
    expect(ResourceTypeSchema.safeParse('invalid-type').success).toBe(false)
    expect(ResourceTypeSchema.safeParse('video').success).toBe(false)
    expect(ResourceTypeSchema.safeParse('').success).toBe(false)
  })
})

describe('ResourceSchema', () => {
  const validResource = {
    id: 'test-video-1',
    type: 'youtube',
    title: 'Test Video',
    url: 'https://youtube.com/watch?v=test',
    transcript: 'This is a test transcript.',
    level: 'B1',
    concepts: ['grammar/tenses'],
    duration: 300,
  }

  it('parses a valid resource with all fields', () => {
    const result = ResourceSchema.safeParse(validResource)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.id).toBe('test-video-1')
      expect(result.data.type).toBe('youtube')
      expect(result.data.concepts).toEqual(['grammar/tenses'])
    }
  })

  it('parses a minimal resource (only required fields)', () => {
    const minimal = {
      id: 'minimal-resource',
      type: 'article',
      title: 'Minimal Article',
      level: 'A2',
    }
    const result = ResourceSchema.safeParse(minimal)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.concepts).toEqual([])
      expect(result.data.url).toBeUndefined()
      expect(result.data.duration).toBeUndefined()
    }
  })

  it('rejects a resource with invalid type', () => {
    const bad = { ...validResource, type: 'invalid-type' }
    const result = ResourceSchema.safeParse(bad)
    expect(result.success).toBe(false)
  })

  it('rejects a resource without required fields', () => {
    const bad = { id: 'no-type' }
    const result = ResourceSchema.safeParse(bad)
    expect(result.success).toBe(false)
  })

  it('defaults concepts to empty array', () => {
    const noConcepts = {
      id: 'no-concepts',
      type: 'podcast',
      title: 'Podcast',
      level: 'C1',
    }
    const result = ResourceSchema.safeParse(noConcepts)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.concepts).toEqual([])
    }
  })

  it('accepts all resource types', () => {
    const types = ['youtube', 'article', 'podcast', 'audio', 'transcript', 'dialogue', 'pronunciation-sample'] as const
    for (const type of types) {
      const resource = {
        id: `resource-${type}`,
        type,
        title: `Test ${type}`,
        level: 'B1',
      }
      expect(ResourceSchema.safeParse(resource).success).toBe(true)
    }
  })
})

describe('LessonSchema resources field', () => {
  const baseLesson = {
    id: 'test-lesson',
    title: 'Test Lesson',
    level: 'B1',
    track: 'grammar',
    estimatedMinutes: 30,
    tags: ['test'],
    concepts: ['grammar/test'],
    prerequisites: [],
    explanation: { english: 'Test explanation' },
    examples: [{ english: 'Example' }],
    checklist: [{ id: 'c1', label: 'Check', required: true }],
    exercises: [{
      id: 'ex1',
      type: 'fill-blank',
      prompt: 'Test prompt',
    }],
  }

  it('defaults resources to empty array', () => {
    const result = LessonSchema.safeParse(baseLesson)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.resources).toEqual([])
    }
  })

  it('accepts a lesson with resource references', () => {
    const withResources = {
      ...baseLesson,
      resources: ['video-1', 'article-1'],
    }
    const result = LessonSchema.safeParse(withResources)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.resources).toEqual(['video-1', 'article-1'])
    }
  })

  it('rejects non-array resources', () => {
    const bad = { ...baseLesson, resources: 'not-an-array' }
    expect(LessonSchema.safeParse(bad).success).toBe(false)
  })
})
