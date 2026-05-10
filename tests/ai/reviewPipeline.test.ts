import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { ReviewPipeline, resetReviewPipeline, initReviewPipeline, hasReviewPipeline, getReviewPipeline } from '../../src/core/ai/reviewPipeline.js'
import { existsSync, unlinkSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('ReviewPipeline class', () => {
  let pipeline: ReviewPipeline

  beforeEach(() => {
    pipeline = new ReviewPipeline()
  })

  describe('addItem', () => {
    it('adds item with correct type and pending status', () => {
      const item = pipeline.addItem('distractor', '{"distractors":["gone","goed"]}')

      expect(item.type).toBe('distractor')
      expect(item.status).toBe('pending')
      expect(item.content).toBe('{"distractors":["gone","goed"]}')
      expect(item.id).toBeDefined()
      expect(item.id.length).toBeGreaterThan(0)
      expect(item.createdAt).toBeDefined()
      expect(item.reviewedAt).toBeNull()
    })

    it('generates unique IDs for each item', () => {
      const item1 = pipeline.addItem('example', 'content1')
      const item2 = pipeline.addItem('example', 'content2')

      expect(item1.id).not.toBe(item2.id)
    })

    it('adds items to internal list', () => {
      pipeline.addItem('paraphrase', 'content1')
      pipeline.addItem('variant', 'content2')
      pipeline.addItem('review-exercise', 'content3')

      expect(pipeline.getAll()).toHaveLength(3)
    })
  })

  describe('approve', () => {
    it('marks item as approved and sets reviewedAt', () => {
      const item = pipeline.addItem('distractor', 'test-content')
      const beforeApproval = item.reviewedAt

      const result = pipeline.approve(item.id)

      expect(result).toBe(true)
      const updated = pipeline.getAll().find(i => i.id === item.id)!
      expect(updated.status).toBe('approved')
      expect(updated.reviewedAt).not.toBeNull()
    })

    it('returns false for non-existent ID', () => {
      const result = pipeline.approve('non-existent-id')

      expect(result).toBe(false)
    })

    it('does not affect other items', () => {
      const item1 = pipeline.addItem('example', 'content1')
      const item2 = pipeline.addItem('example', 'content2')

      pipeline.approve(item1.id)

      expect(pipeline.getAll().find(i => i.id === item1.id)!.status).toBe('approved')
      expect(pipeline.getAll().find(i => i.id === item2.id)!.status).toBe('pending')
    })
  })

  describe('reject', () => {
    it('marks item as rejected', () => {
      const item = pipeline.addItem('variant', 'test-content')

      const result = pipeline.reject(item.id)

      expect(result).toBe(true)
      const updated = pipeline.getAll().find(i => i.id === item.id)!
      expect(updated.status).toBe('rejected')
      expect(updated.reviewedAt).not.toBeNull()
    })

    it('stores rejection notes', () => {
      const item = pipeline.addItem('paraphrase', 'test-content')

      pipeline.reject(item.id, 'Too informal for this context')

      const updated = pipeline.getAll().find(i => i.id === item.id)!
      expect(updated.status).toBe('rejected')
      expect(updated.notes).toBe('Too informal for this context')
    })

    it('returns false for non-existent ID', () => {
      const result = pipeline.reject('non-existent-id')

      expect(result).toBe(false)
    })
  })

  describe('modify', () => {
    it('updates content and sets status to modified', () => {
      const item = pipeline.addItem('review-exercise', 'original-content')
      const newContent = 'modified-content'

      const result = pipeline.modify(item.id, newContent)

      expect(result).toBe(true)
      const updated = pipeline.getAll().find(i => i.id === item.id)!
      expect(updated.content).toBe('modified-content')
      expect(updated.status).toBe('modified')
      expect(updated.reviewedAt).not.toBeNull()
    })

    it('returns false for non-existent ID', () => {
      const result = pipeline.modify('non-existent-id', 'new-content')

      expect(result).toBe(false)
    })
  })

  describe('getPending / getAll / getStats', () => {
    it('getPending returns only pending items', () => {
      const item1 = pipeline.addItem('distractor', 'a')
      const item2 = pipeline.addItem('example', 'b')
      const item3 = pipeline.addItem('variant', 'c')

      pipeline.approve(item1.id)
      pipeline.reject(item2.id)

      const pending = pipeline.getPending()

      expect(pending).toHaveLength(1)
      expect(pending[0].id).toBe(item3.id)
    })

    it('getAll returns all items', () => {
      pipeline.addItem('distractor', 'a')
      pipeline.addItem('example', 'b')

      const all = pipeline.getAll()

      expect(all).toHaveLength(2)
    })

    it('getStats shows correct counts', () => {
      const a = pipeline.addItem('distractor', 'a')
      const b = pipeline.addItem('example', 'b')
      const c = pipeline.addItem('variant', 'c')
      const d = pipeline.addItem('paraphrase', 'd')

      pipeline.approve(a.id)
      pipeline.reject(b.id)
      pipeline.modify(c.id, 'new-content')
      // d stays pending

      const stats = pipeline.getStats()

      expect(stats.pending).toBe(1)
      expect(stats.approved).toBe(1)
      expect(stats.rejected).toBe(1)
      expect(stats.modified).toBe(1)
      expect(stats.total).toBe(4)
    })
  })

  describe('persistence', () => {
    let tmpDir: string
    let dataPath: string

    beforeEach(() => {
      tmpDir = mkdtempSync(join(tmpdir(), 'review-pipeline-test-'))
      dataPath = join(tmpDir, 'review-items.json')
    })

    afterEach(() => {
      try {
        if (existsSync(dataPath)) unlinkSync(dataPath)
        if (existsSync(dataPath + '.tmp')) unlinkSync(dataPath + '.tmp')
      } catch { /* ignore cleanup errors */ }
    })

    it('save and load round-trip preserves data', () => {
      pipeline.addItem('distractor', '{"distractors":["gone"]}')
      const item2 = pipeline.addItem('example', '{"sentence":"test"}')
      pipeline.approve(item2.id)

      pipeline.save(dataPath)

      const loaded = new ReviewPipeline()
      loaded.load(dataPath)

      const items = loaded.getAll()
      expect(items).toHaveLength(2)
      expect(items[0].type).toBe('distractor')
      expect(items[0].status).toBe('pending')
      expect(items[0].content).toBe('{"distractors":["gone"]}')
      expect(items[1].type).toBe('example')
      expect(items[1].status).toBe('approved')
      expect(items[1].reviewedAt).not.toBeNull()
    })
  })
})

describe('singleton', () => {
  afterEach(() => {
    resetReviewPipeline()
  })

  it('initReviewPipeline creates and returns instance', () => {
    const instance = initReviewPipeline()

    expect(instance).toBeInstanceOf(ReviewPipeline)
    expect(hasReviewPipeline()).toBe(true)
  })

  it('getReviewPipeline returns the initialized instance', () => {
    const instance = initReviewPipeline()

    expect(getReviewPipeline()).toBe(instance)
  })

  it('getReviewPipeline throws when not initialized', () => {
    resetReviewPipeline()

    expect(() => getReviewPipeline()).toThrow('not initialized')
  })

  it('resetReviewPipeline clears the singleton', () => {
    initReviewPipeline()
    expect(hasReviewPipeline()).toBe(true)

    resetReviewPipeline()

    expect(hasReviewPipeline()).toBe(false)
  })

  it('initReviewPipeline is idempotent', () => {
    const a = initReviewPipeline()
    const b = initReviewPipeline()

    expect(a).toBe(b)
  })
})
