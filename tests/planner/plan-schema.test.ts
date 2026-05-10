import { describe, it, expect } from 'vitest'
import { PlanTaskSchema, DailyPlanSchema } from '../../src/core/planner/schema.js'

describe('PlanTaskSchema', () => {
  it('accepts watch task type', () => {
    const watchTask = {
      id: 'watch-video-1-2026-05-10',
      type: 'watch',
      description: 'Watch: Present Simple Explained',
      estimatedMinutes: 10,
      priority: 'medium' as const,
    }
    const result = PlanTaskSchema.safeParse(watchTask)
    expect(result.success).toBe(true)
  })

  it('accepts read task type', () => {
    const readTask = {
      id: 'read-article-1-2026-05-10',
      type: 'read',
      description: 'Read: Daily Routines Guide',
      estimatedMinutes: 15,
      priority: 'low' as const,
    }
    const result = PlanTaskSchema.safeParse(readTask)
    expect(result.success).toBe(true)
  })

  it('accepts resourceId field', () => {
    const task = {
      id: 'watch-video-1-2026-05-10',
      type: 'watch',
      description: 'Watch video',
      resourceId: 'present-simple-explained',
      estimatedMinutes: 10,
      priority: 'medium' as const,
    }
    const result = PlanTaskSchema.safeParse(task)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.resourceId).toBe('present-simple-explained')
    }
  })

  it('rejects invalid task type', () => {
    const bad = {
      id: 'bad-task',
      type: 'invalid-type',
      description: 'Bad',
      estimatedMinutes: 5,
      priority: 'low' as const,
    }
    expect(PlanTaskSchema.safeParse(bad).success).toBe(false)
  })
})
