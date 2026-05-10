import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import type { DifficultyRecord, PlannerConfig } from './schema.js'
import { DifficultyRecordArraySchema, PlannerConfigSchema } from './schema.js'

export class DifficultyTracker {
  private _records = new Map<string, DifficultyRecord>()
  private _config: PlannerConfig

  constructor(config?: Partial<PlannerConfig>) {
    this._config = PlannerConfigSchema.parse(config ?? {})
  }

  // ── CRUD ──

  get(conceptId: string): DifficultyRecord | undefined {
    return this._records.get(conceptId)
  }

  getAll(): DifficultyRecord[] {
    return Array.from(this._records.values())
  }

  upsert(conceptId: string, partial: Partial<DifficultyRecord>): void {
    const existing = this._records.get(conceptId)
    if (existing) {
      this._records.set(conceptId, { ...existing, ...partial })
    } else {
      this._records.set(conceptId, {
        conceptId,
        difficulty: 5,
        successRate: 0,
        attempts: 0,
        lastSeenAt: null,
        ...partial,
      })
    }
  }

  // ── Attempt recording ──

  recordAttempt(
    conceptId: string,
    difficulty: number,
    correct: boolean,
    responseTimeMs?: number,
  ): void {
    const existing = this._records.get(conceptId)
    const now = new Date().toISOString()

    if (!existing) {
      this._records.set(conceptId, {
        conceptId,
        difficulty,
        successRate: correct ? 1 : 0,
        attempts: 1,
        avgResponseTimeMs: responseTimeMs,
        lastSeenAt: now,
      })
      return
    }

    // Weighted moving average — last 10 attempts weighted more heavily
    const weight = Math.min(existing.attempts, 9)
    const newSuccessRate =
      (existing.successRate * weight + (correct ? 1 : 0)) / (weight + 1)

    // Running average for response time
    let newAvgResponseTimeMs = existing.avgResponseTimeMs
    if (responseTimeMs !== undefined) {
      if (existing.avgResponseTimeMs !== undefined) {
        newAvgResponseTimeMs = Math.round(
          (existing.avgResponseTimeMs * existing.attempts + responseTimeMs) /
            (existing.attempts + 1),
        )
      } else {
        newAvgResponseTimeMs = responseTimeMs
      }
    }

    this._records.set(conceptId, {
      ...existing,
      successRate: newSuccessRate,
      attempts: existing.attempts + 1,
      avgResponseTimeMs: newAvgResponseTimeMs,
      lastSeenAt: now,
    })
  }

  // ── Difficulty recommendation ──

  recommendedDifficulty(conceptId: string, baseDifficulty?: number): number {
    const record = this._records.get(conceptId)
    if (!record) return baseDifficulty ?? 5

    if (record.successRate > 0.75) {
      return Math.min(10, record.difficulty + this._config.challengeZoneOffset)
    }
    if (record.successRate < 0.4) {
      return Math.max(1, record.difficulty - 1)
    }
    return record.difficulty
  }

  getSuccessRate(conceptId: string): number {
    return this._records.get(conceptId)?.successRate ?? 0
  }

  getOptimalChallengeZone(
    conceptId: string,
    baseDifficulty?: number,
  ): { min: number; max: number } {
    const rec = this.recommendedDifficulty(conceptId, baseDifficulty)
    return {
      min: Math.max(1, rec - 1),
      max: Math.min(10, rec + 1),
    }
  }

  // ── Persistence ──

  save(filePath: string): void {
    const data = JSON.stringify(this.getAll(), null, 2)
    const tmpPath = filePath + '.tmp'
    writeFileSync(tmpPath, data, 'utf-8')
    renameSync(tmpPath, filePath)
  }

  load(filePath: string): void {
    if (!existsSync(filePath)) return
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      const records = DifficultyRecordArraySchema.parse(parsed)
      this._records.clear()
      for (const record of records) {
        this._records.set(record.conceptId, record)
      }
    } catch {
      // Corrupted file — start fresh
      this._records.clear()
    }
  }
}

// ── Module-level singleton ──

let _instance: DifficultyTracker | null = null

export function initDifficultyTracker(
  config?: Partial<PlannerConfig>,
): DifficultyTracker {
  if (!_instance) {
    _instance = new DifficultyTracker(config)
  }
  return _instance
}

export function getDifficultyTracker(): DifficultyTracker {
  if (!_instance) {
    throw new Error(
      'DifficultyTracker not initialized. Call initDifficultyTracker() first.',
    )
  }
  return _instance
}

export function hasDifficultyTracker(): boolean {
  return _instance !== null
}

export function resetDifficultyTracker(): void {
  _instance = null
}
