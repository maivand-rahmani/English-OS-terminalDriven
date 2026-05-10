import { describe, it, expect, beforeEach } from 'vitest'
import {
  DifficultyTracker,
  initDifficultyTracker,
  getDifficultyTracker,
  hasDifficultyTracker,
  resetDifficultyTracker,
} from '../../src/core/planner/difficultyTracker.js'

describe('recordAttempt', () => {
  let tracker: DifficultyTracker

  beforeEach(() => {
    tracker = new DifficultyTracker()
  })

  it('creates a new record with the given difficulty on correct attempt', () => {
    tracker.recordAttempt('concept-a', 3, true)
    const record = tracker.get('concept-a')
    expect(record).toBeDefined()
    expect(record!.conceptId).toBe('concept-a')
    expect(record!.difficulty).toBe(3)
    expect(record!.successRate).toBe(1)
    expect(record!.attempts).toBe(1)
  })

  it('creates a new record with successRate 0 on incorrect attempt', () => {
    tracker.recordAttempt('concept-b', 5, false)
    const record = tracker.get('concept-b')
    expect(record).toBeDefined()
    expect(record!.difficulty).toBe(5)
    expect(record!.successRate).toBe(0)
    expect(record!.attempts).toBe(1)
  })

  it('updates successRate upward after a correct attempt', () => {
    tracker.recordAttempt('c', 5, false)
    tracker.recordAttempt('c', 5, true)
    const record = tracker.get('c')!
    expect(record.successRate).toBeGreaterThan(0)
    expect(record.successRate).toBeLessThan(1)
  })

  it('updates successRate downward after an incorrect attempt', () => {
    tracker.recordAttempt('c', 5, true)
    tracker.recordAttempt('c', 5, false)
    const record = tracker.get('c')!
    expect(record.successRate).toBeLessThan(1)
  })

  it('computes weighted moving average over multiple attempts', () => {
    for (let i = 0; i < 9; i++) {
      tracker.recordAttempt('c', 5, true)
    }
    let record = tracker.get('c')!
    expect(record.successRate).toBeGreaterThan(0.9)

    tracker.recordAttempt('c', 5, false)
    record = tracker.get('c')!
    // weight caps at 9 → newRate = (1 * 9 + 0) / 10 = 0.9
    expect(record.successRate).toBe(0.9)
  })

  it('tracks attempt count', () => {
    tracker.recordAttempt('c', 5, true)
    tracker.recordAttempt('c', 5, false)
    tracker.recordAttempt('c', 5, true)
    expect(tracker.get('c')!.attempts).toBe(3)
  })

  it('tracks average response time', () => {
    tracker.recordAttempt('c', 5, true, 2000)
    tracker.recordAttempt('c', 5, true, 4000)
    const record = tracker.get('c')!
    expect(record.avgResponseTimeMs).toBe(3000) // (2000 + 4000) / 2
  })

  it('updates lastSeenAt to a recent timestamp', () => {
    const before = new Date(Date.now() - 1000).toISOString()
    tracker.recordAttempt('c', 5, true)
    const after = new Date(Date.now() + 1000).toISOString()
    const lastSeen = tracker.get('c')!.lastSeenAt
    expect(lastSeen).toBeTruthy()
    expect(lastSeen! >= before).toBe(true)
    expect(lastSeen! <= after).toBe(true)
  })
})

describe('recommendedDifficulty', () => {
  let tracker: DifficultyTracker

  beforeEach(() => {
    tracker = new DifficultyTracker()
  })

  it('returns baseDifficulty for unknown concept', () => {
    expect(tracker.recommendedDifficulty('unknown', 7)).toBe(7)
  })

  it('returns default 5 for unknown concept when no base given', () => {
    expect(tracker.recommendedDifficulty('unknown')).toBe(5)
  })

  it('increases difficulty when successRate > 0.75', () => {
    tracker.upsert('c', { difficulty: 5, successRate: 0.9, attempts: 5, lastSeenAt: null })
    // challengeZoneOffset defaults to 2
    expect(tracker.recommendedDifficulty('c')).toBe(7) // 5 + 2 = 7
  })

  it('decreases difficulty when successRate < 0.4', () => {
    tracker.upsert('c', { difficulty: 5, successRate: 0.2, attempts: 5, lastSeenAt: null })
    expect(tracker.recommendedDifficulty('c')).toBe(4) // 5 - 1 = 4
  })

  it('maintains difficulty when successRate is in the middle range', () => {
    tracker.upsert('c', { difficulty: 6, successRate: 0.6, attempts: 5, lastSeenAt: null })
    expect(tracker.recommendedDifficulty('c')).toBe(6)
  })

  it('clamps recommended difficulty to [1, 10]', () => {
    // Already at max difficulty with high success → clamped to 10
    tracker.upsert('c', { difficulty: 10, successRate: 0.9, attempts: 5, lastSeenAt: null })
    expect(tracker.recommendedDifficulty('c')).toBe(10)

    // Already at min difficulty with low success → clamped to 1
    tracker.upsert('d', { difficulty: 1, successRate: 0.2, attempts: 5, lastSeenAt: null })
    expect(tracker.recommendedDifficulty('d')).toBe(1)
  })
})

describe('getSuccessRate', () => {
  let tracker: DifficultyTracker

  beforeEach(() => {
    tracker = new DifficultyTracker()
  })

  it('returns 0 for unknown concept', () => {
    expect(tracker.getSuccessRate('unknown')).toBe(0)
  })

  it('returns stored successRate for known concept', () => {
    tracker.recordAttempt('c', 5, true)
    expect(tracker.getSuccessRate('c')).toBe(1)

    tracker.recordAttempt('c', 5, false)
    expect(tracker.getSuccessRate('c')).toBe(0.5)
  })
})

describe('getOptimalChallengeZone', () => {
  let tracker: DifficultyTracker

  beforeEach(() => {
    tracker = new DifficultyTracker()
  })

  it('returns zone around recommended difficulty', () => {
    tracker.upsert('c', { difficulty: 5, successRate: 0.6, attempts: 5, lastSeenAt: null })
    const zone = tracker.getOptimalChallengeZone('c')
    expect(zone.min).toBe(4)
    expect(zone.max).toBe(6)
  })

  it('clamps zone to [1, 10]', () => {
    tracker.upsert('c', { difficulty: 10, successRate: 0.9, attempts: 5, lastSeenAt: null })
    const zone = tracker.getOptimalChallengeZone('c')
    expect(zone.min).toBeGreaterThanOrEqual(1)
    expect(zone.max).toBeLessThanOrEqual(10)
  })

  it('uses baseDifficulty for unknown concepts', () => {
    const zone = tracker.getOptimalChallengeZone('unknown', 7)
    expect(zone.min).toBe(6)
    expect(zone.max).toBe(8)
  })
})

describe('persistence', () => {
  let tracker: DifficultyTracker
  let tmpFile: string

  beforeEach(() => {
    tracker = new DifficultyTracker()
    tmpFile = `/tmp/test-difficulty-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
  })

  it('save + load round-trip preserves data', () => {
    tracker.recordAttempt('c1', 3, true, 1500)
    tracker.recordAttempt('c2', 7, false, 2500)
    tracker.save(tmpFile)

    const loaded = new DifficultyTracker()
    loaded.load(tmpFile)
    expect(loaded.get('c1')!.attempts).toBe(1)
    expect(loaded.get('c1')!.difficulty).toBe(3)
    expect(loaded.get('c1')!.successRate).toBe(1)
    expect(loaded.get('c1')!.avgResponseTimeMs).toBe(1500)
    expect(loaded.get('c2')!.attempts).toBe(1)
    expect(loaded.get('c2')!.difficulty).toBe(7)
    expect(loaded.get('c2')!.successRate).toBe(0)
  })

  it('load returns empty for missing file', () => {
    const loaded = new DifficultyTracker()
    loaded.load('/tmp/nonexistent-difficulty-file.json')
    expect(loaded.getAll()).toEqual([])
  })

  it('load handles corrupted file gracefully', () => {
    const { writeFileSync } = require('node:fs')
    writeFileSync(tmpFile, 'not valid json{', 'utf-8')
    const loaded = new DifficultyTracker()
    loaded.load(tmpFile)
    expect(loaded.getAll()).toEqual([])
  })

  it('save uses atomic write with no .tmp residue', () => {
    tracker.recordAttempt('c', 5, true)
    tracker.save(tmpFile)
    const { existsSync } = require('node:fs')
    expect(existsSync(tmpFile + '.tmp')).toBe(false)
  })
})

describe('module singleton', () => {
  beforeEach(() => {
    resetDifficultyTracker()
  })

  it('initDifficultyTracker creates a new instance', () => {
    const dt = initDifficultyTracker()
    expect(dt).toBeInstanceOf(DifficultyTracker)
  })

  it('getDifficultyTracker returns the same instance after init', () => {
    const dt1 = initDifficultyTracker()
    const dt2 = getDifficultyTracker()
    expect(dt1).toBe(dt2)
  })

  it('getDifficultyTracker throws before init', () => {
    expect(() => getDifficultyTracker()).toThrow('not initialized')
  })

  it('hasDifficultyTracker reports correct state', () => {
    expect(hasDifficultyTracker()).toBe(false)
    initDifficultyTracker()
    expect(hasDifficultyTracker()).toBe(true)
  })

  it('resetDifficultyTracker clears the singleton', () => {
    initDifficultyTracker()
    expect(hasDifficultyTracker()).toBe(true)
    resetDifficultyTracker()
    expect(hasDifficultyTracker()).toBe(false)
  })
})
