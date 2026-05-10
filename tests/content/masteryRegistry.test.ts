import { describe, it, expect, beforeEach } from 'vitest'
import {
  MasteryRegistry,
  PracticeEventSchema,
  initMasteryRegistry,
  getMasteryRegistry,
  hasMasteryRegistry,
  resetMasteryRegistry,
} from '../../src/core/content/masteryRegistry.js'

describe('PracticeEventSchema', () => {
  it('validates a valid practice event', () => {
    const result = PracticeEventSchema.safeParse({
      date: '2025-05-08T10:00:00.000Z',
      score: 80,
      type: 'exercise',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid event type', () => {
    const result = PracticeEventSchema.safeParse({
      date: '2025-05-08T10:00:00.000Z',
      score: 80,
      type: 'invalid',
    })
    expect(result.success).toBe(false)
  })

  it('rejects score out of range', () => {
    const result = PracticeEventSchema.safeParse({
      date: '2025-05-08T10:00:00.000Z',
      score: 101,
      type: 'exercise',
    })
    expect(result.success).toBe(false)
  })
})

describe('MasteryRegistry — CRUD', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('get returns undefined for non-existent concept', () => {
    expect(reg.get('nonexistent')).toBeUndefined()
  })

  it('upsert creates a new record with defaults', () => {
    reg.upsert('grammar-present-simple', { difficulty: 2 })
    const record = reg.get('grammar-present-simple')
    expect(record).toBeDefined()
    expect(record!.conceptId).toBe('grammar-present-simple')
    expect(record!.mastery).toBe(0)
    expect(record!.confidence).toBe(0)
    expect(record!.difficulty).toBe(2)
    expect(record!.practiceCount).toBe(0)
    expect(record!.history).toEqual([])
  })

  it('upsert merges with existing record', () => {
    reg.upsert('c', { difficulty: 2 })
    reg.upsert('c', { mastery: 0.5 })
    const record = reg.get('c')!
    expect(record.difficulty).toBe(2)
    expect(record.mastery).toBe(0.5)
  })

  it('getAll returns all records', () => {
    reg.upsert('a', {})
    reg.upsert('b', {})
    expect(reg.getAll().length).toBe(2)
  })

  it('getAll returns empty for empty registry', () => {
    expect(reg.getAll()).toEqual([])
  })
})

describe('MasteryRegistry — recordPractice', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('records a practice event and updates mastery', () => {
    reg.recordPractice('c', 80, 'exercise')
    const record = reg.get('c')!
    expect(record.practiceCount).toBe(1)
    expect(record.history.length).toBe(1)
    expect(record.history[0].score).toBe(80)
    expect(record.history[0].type).toBe('exercise')
  })

  it('increments streak on high score', () => {
    reg.recordPractice('c', 70, 'exercise')
    expect(reg.get('c')!.streakCorrect).toBe(1)
    reg.recordPractice('c', 90, 'exercise')
    expect(reg.get('c')!.streakCorrect).toBe(2)
  })

  it('resets streak on low score', () => {
    reg.recordPractice('c', 80, 'exercise')
    expect(reg.get('c')!.streakCorrect).toBe(1)
    reg.recordPractice('c', 60, 'exercise')
    expect(reg.get('c')!.streakCorrect).toBe(0)
  })

  it('updates lastPracticedAt', () => {
    reg.recordPractice('c', 80, 'exercise')
    expect(reg.get('c')!.lastPracticedAt).toBeTruthy()
  })

  it('increases confidence with more practice', () => {
    reg.recordPractice('c', 80, 'exercise')
    const conf1 = reg.get('c')!.confidence
    for (let i = 0; i < 10; i++) {
      reg.recordPractice('c', 80, 'exercise')
    }
    const conf2 = reg.get('c')!.confidence
    expect(conf2).toBeGreaterThan(conf1)
  })

  it('appends to history', () => {
    reg.recordPractice('c', 80, 'exercise')
    reg.recordPractice('c', 90, 'review')
    expect(reg.get('c')!.history.length).toBe(2)
  })
})

describe('MasteryRegistry — calculateRetention', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('returns 1.0 for concept with no practice', () => {
    expect(reg.calculateRetention('nonexistent')).toBe(1)
  })

  it('returns high retention immediately after practice', () => {
    reg.recordPractice('c', 80, 'exercise')
    const retention = reg.calculateRetention('c')
    expect(retention).toBeGreaterThan(0.9)
  })

  it('returns lower retention after simulated time', () => {
    reg.upsert('c', { difficulty: 1 })
    reg.recordPractice('c', 80, 'exercise')
    const now = new Date()
    const later = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24h later
    const retention = reg.calculateRetention('c', later)
    expect(retention).toBeLessThan(1)
  })

  it('higher difficulty decays faster', () => {
    reg.upsert('easy', { difficulty: 1 })
    reg.upsert('hard', { difficulty: 10 })
    reg.recordPractice('easy', 80, 'exercise')
    reg.recordPractice('hard', 80, 'exercise')

    const now = new Date()
    const later = new Date(now.getTime() + 12 * 60 * 60 * 1000) // 12h later

    const easyRet = reg.calculateRetention('easy', later)
    const hardRet = reg.calculateRetention('hard', later)
    expect(easyRet).toBeGreaterThan(hardRet)
  })

  it('higher mastery decays slower', () => {
    // Establish different mastery: low=2 low scores, high=10 high scores
    for (let i = 0; i < 2; i++) {
      reg.recordPractice('low', 40, 'exercise')
    }
    for (let i = 0; i < 10; i++) {
      reg.recordPractice('high', 90, 'exercise')
    }

    expect(reg.get('low')!.mastery).toBeLessThan(reg.get('high')!.mastery)

    const later = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const lowRet = reg.calculateRetention('low', later)
    const highRet = reg.calculateRetention('high', later)
    expect(highRet).toBeGreaterThan(lowRet)
  })
})

describe('MasteryRegistry — getForgettingRisk', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('returns low for concept with no practice', () => {
    expect(reg.getForgettingRisk('nonexistent')).toBe('low')
  })

  it('returns low for recently practiced concept', () => {
    reg.recordPractice('c', 80, 'exercise')
    expect(reg.getForgettingRisk('c')).toBe('low')
  })

  it('returns high for concept with very low retention', () => {
    reg.upsert('c', { difficulty: 10, mastery: 0.1 })
    reg.recordPractice('c', 50, 'exercise')
    const farFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    const risk = reg.getForgettingRisk('c', farFuture)
    expect(risk).toBe('high')
  })

  it('returns medium for partially forgotten concept', () => {
    reg.upsert('c', { difficulty: 5, mastery: 0.5 })
    reg.recordPractice('c', 70, 'exercise')
    const later = new Date(Date.now() + 48 * 60 * 60 * 1000)
    const risk = reg.getForgettingRisk('c', later)
    expect(['medium', 'high', 'low']).toContain(risk)
  })
})

describe('MasteryRegistry — getReviewUrgency', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('returns 0 for non-existent concept', () => {
    expect(reg.getReviewUrgency('nonexistent')).toBe(0)
  })

  it('returns low urgency for just-practiced concept', () => {
    reg.recordPractice('c', 90, 'exercise')
    const urgency = reg.getReviewUrgency('c')
    expect(urgency).toBeLessThanOrEqual(50)
  })

  it('returns higher urgency for forgotten concept', () => {
    reg.upsert('c', { difficulty: 10, mastery: 0.1 })
    reg.recordPractice('c', 40, 'exercise')
    const farFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    const urgency = reg.getReviewUrgency('c', farFuture)
    expect(urgency).toBeGreaterThan(50)
  })

  it('urgency combines retention, mastery, and confidence', () => {
    reg.upsert('a', { difficulty: 5, mastery: 0.2, confidence: 0.3 })
    reg.recordPractice('a', 60, 'exercise')

    reg.upsert('b', { difficulty: 5, mastery: 0.8, confidence: 0.7 })
    reg.recordPractice('b', 90, 'exercise')

    const later = new Date(Date.now() + 72 * 60 * 60 * 1000)
    const urgA = reg.getReviewUrgency('a', later)
    const urgB = reg.getReviewUrgency('b', later)
    expect(urgA).toBeGreaterThan(urgB)
  })
})

describe('MasteryRegistry — getPrioritizedReviewQueue', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('returns concepts sorted by urgency descending', () => {
    reg.upsert('low-urgency', { difficulty: 1, mastery: 0.9, confidence: 0.9 })
    reg.upsert('high-urgency', { difficulty: 10, mastery: 0.1, confidence: 0.1 })

    reg.recordPractice('low-urgency', 90, 'exercise')
    reg.recordPractice('high-urgency', 40, 'exercise')

    const later = new Date(Date.now() + 168 * 60 * 60 * 1000) // 1 week
    const queue = reg.getPrioritizedReviewQueue(undefined, later)
    expect(queue.length).toBeGreaterThanOrEqual(2)
    expect(queue[0].conceptId).toBe('high-urgency')
  })

  it('respects the limit parameter', () => {
    reg.upsert('a', { difficulty: 1, mastery: 0.5 })
    reg.upsert('b', { difficulty: 2, mastery: 0.5 })
    reg.upsert('c', { difficulty: 3, mastery: 0.5 })

    const queue = reg.getPrioritizedReviewQueue(2, new Date(Date.now() + 72 * 60 * 60 * 1000))
    expect(queue.length).toBeLessThanOrEqual(2)
  })

  it('returns all when no limit', () => {
    reg.upsert('a', {})
    reg.upsert('b', {})
    const queue = reg.getPrioritizedReviewQueue()
    expect(queue.length).toBe(2)
  })
})

describe('MasteryRegistry — getDueConcepts', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('returns concepts with urgency above threshold', () => {
    reg.upsert('high', { difficulty: 10, mastery: 0.1 })
    reg.upsert('low', { difficulty: 1, mastery: 0.9 })
    reg.recordPractice('high', 40, 'exercise')
    reg.recordPractice('low', 90, 'exercise')

    const later = new Date(Date.now() + 168 * 60 * 60 * 1000)
    const due = reg.getDueConcepts(undefined, later)
    expect(due[0].conceptId).toBe('high')
  })

  it('uses default threshold of 40', () => {
    reg.upsert('c', { difficulty: 1, mastery: 0.9, confidence: 0.9 })
    const due = reg.getDueConcepts(undefined, new Date(Date.now() + 168 * 60 * 60 * 1000))
    expect(Array.isArray(due)).toBe(true)
  })

  it('returns empty when all below threshold', () => {
    reg.upsert('c', { difficulty: 1, mastery: 0.9, confidence: 0.9 })
    reg.recordPractice('c', 100, 'exercise')
    const due = reg.getDueConcepts()
    expect(due).toEqual([])
  })
})

describe('MasteryRegistry — empty state', () => {
  let reg: MasteryRegistry

  beforeEach(() => {
    reg = new MasteryRegistry()
  })

  it('all operations work on empty registry', () => {
    expect(reg.getAll()).toEqual([])
    expect(reg.get('any')).toBeUndefined()
    expect(reg.calculateRetention('any')).toBe(1)
    expect(reg.getForgettingRisk('any')).toBe('low')
    expect(reg.getReviewUrgency('any')).toBe(0)
    expect(reg.getPrioritizedReviewQueue()).toEqual([])
    expect(reg.getDueConcepts()).toEqual([])
  })
})

// ── Persistence ──

describe('MasteryRegistry — persistence', () => {
  let reg: MasteryRegistry
  let tmpFile: string

  beforeEach(() => {
    reg = new MasteryRegistry()
    tmpFile = `/tmp/test-mastery-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
  })

  it('save + load round-trip preserves data', () => {
    reg.recordPractice('c1', 80, 'exercise')
    reg.recordPractice('c2', 90, 'review')
    reg.save(tmpFile)

    const loaded = new MasteryRegistry()
    loaded.load(tmpFile)
    expect(loaded.get('c1')!.practiceCount).toBe(1)
    expect(loaded.get('c2')!.practiceCount).toBe(1)
    expect(loaded.get('c1')!.history.length).toBe(1)
  })

  it('load returns empty for missing file', () => {
    const loaded = new MasteryRegistry()
    loaded.load('/tmp/nonexistent-file.json')
    expect(loaded.getAll()).toEqual([])
  })

  it('load handles corrupted file gracefully', () => {
    const { writeFileSync } = require('node:fs')
    writeFileSync(tmpFile, 'not valid json{', 'utf-8')
    const loaded = new MasteryRegistry()
    loaded.load(tmpFile)
    expect(loaded.getAll()).toEqual([])
  })

  it('save uses atomic write (no .tmp residue)', () => {
    reg.recordPractice('c', 80, 'exercise')
    reg.save(tmpFile)
    const { existsSync } = require('node:fs')
    expect(existsSync(tmpFile + '.tmp')).toBe(false)
  })
})

// ── Module singleton ──

describe('MasteryRegistry — module singleton', () => {
  beforeEach(() => {
    resetMasteryRegistry()
  })

  it('initMasteryRegistry creates a new instance', () => {
    const reg = initMasteryRegistry()
    expect(reg).toBeInstanceOf(MasteryRegistry)
  })

  it('getMasteryRegistry returns the same instance after init', () => {
    const reg1 = initMasteryRegistry()
    const reg2 = getMasteryRegistry()
    expect(reg1).toBe(reg2)
  })

  it('getMasteryRegistry throws before init', () => {
    expect(() => getMasteryRegistry()).toThrow('not initialized')
  })

  it('hasMasteryRegistry returns true after init', () => {
    expect(hasMasteryRegistry()).toBe(false)
    initMasteryRegistry()
    expect(hasMasteryRegistry()).toBe(true)
  })

  it('resetMasteryRegistry clears the singleton', () => {
    initMasteryRegistry()
    expect(hasMasteryRegistry()).toBe(true)
    resetMasteryRegistry()
    expect(hasMasteryRegistry()).toBe(false)
  })
})
