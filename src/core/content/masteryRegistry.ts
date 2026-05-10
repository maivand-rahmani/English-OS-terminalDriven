import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { z } from 'zod'

// ── Schemas ──

export const PracticeEventSchema = z.object({
  date: z.string().datetime(),
  score: z.number().min(0).max(100),
  type: z.enum(['exercise', 'review', 'test', 'production']),
  lessonId: z.string().optional(),
})

export type PracticeEvent = z.infer<typeof PracticeEventSchema>

export const MasteryRecordSchema = z.object({
  conceptId: z.string(),
  mastery: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  lastPracticedAt: z.string().datetime().nullable(),
  practiceCount: z.number().int().min(0),
  streakCorrect: z.number().int().min(0),
  difficulty: z.number().int().min(1).max(10),
  history: z.array(PracticeEventSchema),
})

export type MasteryRecord = z.infer<typeof MasteryRecordSchema>

function createDefaultRecord(conceptId: string, defaults?: Partial<MasteryRecord>): MasteryRecord {
  return {
    conceptId,
    mastery: 0,
    confidence: 0,
    lastPracticedAt: null,
    practiceCount: 0,
    streakCorrect: 0,
    difficulty: 5,
    history: [],
    ...defaults,
  }
}

export class MasteryRegistry {
  private _records = new Map<string, MasteryRecord>()

  // ── CRUD ──

  get(conceptId: string): MasteryRecord | undefined {
    return this._records.get(conceptId)
  }

  getAll(): MasteryRecord[] {
    return Array.from(this._records.values())
  }

  upsert(conceptId: string, partial: Partial<MasteryRecord>): void {
    const existing = this._records.get(conceptId)
    if (existing) {
      this._records.set(conceptId, { ...existing, ...partial })
    } else {
      this._records.set(conceptId, createDefaultRecord(conceptId, partial))
    }
  }

  // ── Practice recording ──

  recordPractice(
    conceptId: string,
    score: number,
    type: PracticeEvent['type'],
    lessonId?: string,
  ): void {
    const event: PracticeEvent = {
      date: new Date().toISOString(),
      score,
      type,
      ...(lessonId ? { lessonId } : {}),
    }

    const existing = this._records.get(conceptId)
    if (!existing) {
      this._records.set(conceptId, createDefaultRecord(conceptId))
    }

    const record = this._records.get(conceptId)!
    record.history.push(event)
    record.lastPracticedAt = event.date
    record.practiceCount += 1

    // Weighted moving average — recent events weighted higher
    const recent = record.history.slice(-10)
    const totalWeight = (recent.length * (recent.length + 1)) / 2
    let weightedSum = 0
    for (let i = 0; i < recent.length; i++) {
      weightedSum += recent[i].score * (i + 1)
    }
    record.mastery = totalWeight > 0 ? Math.min(1, weightedSum / totalWeight / 100) : 0

    // Confidence: logarithmic curve based on practice count
    record.confidence = Math.min(0.95, Math.log(record.practiceCount + 1) / Math.log(20))

    // Streak tracking
    if (score >= 70) {
      record.streakCorrect += 1
    } else {
      record.streakCorrect = 0
    }
  }

  // ── Decay & retention ──

  calculateRetention(conceptId: string, now?: Date): number {
    const record = this._records.get(conceptId)
    if (!record || !record.lastPracticedAt) return 1

    const elapsedMs = (now ?? new Date()).getTime() - new Date(record.lastPracticedAt).getTime()
    const elapsedHours = Math.max(0, elapsedMs / (1000 * 60 * 60))

    // stability = (11 - difficulty) * 10 * (1 + mastery * 2)
    // Inverted difficulty: easier concepts (lower difficulty) have higher stability
    const stability = (11 - record.difficulty) * 10 * (1 + record.mastery * 2)
    if (stability <= 0) return 1

    return Math.exp(-elapsedHours / stability)
  }

  // ── Forgetting risk ──

  getForgettingRisk(conceptId: string, now?: Date): 'high' | 'medium' | 'low' {
    const retention = this.calculateRetention(conceptId, now)
    if (retention < 0.4) return 'high'
    if (retention < 0.7) return 'medium'
    return 'low'
  }

  // ── Review urgency ──

  getReviewUrgency(conceptId: string, now?: Date): number {
    const record = this._records.get(conceptId)
    if (!record) return 0

    const retention = this.calculateRetention(conceptId, now)
    const decayComponent = (1 - retention) * 50
    const masteryComponent = (1 - record.mastery) * 30
    const confidenceComponent = (1 - record.confidence) * 20

    return Math.round(decayComponent + masteryComponent + confidenceComponent)
  }

  // ── Prioritized queue ──

  getPrioritizedReviewQueue(limit?: number, now?: Date): MasteryRecord[] {
    const withUrgency = this.getAll().map(record => ({
      record,
      urgency: this.getReviewUrgency(record.conceptId, now),
    }))

    withUrgency.sort((a, b) => b.urgency - a.urgency)

    const limited = limit ? withUrgency.slice(0, limit) : withUrgency
    return limited.map(item => item.record)
  }

  // ── Due concepts ──

  getDueConcepts(threshold?: number, now?: Date): MasteryRecord[] {
    const t = threshold ?? 40
    const withUrgency = this.getAll().map(record => ({
      record,
      urgency: this.getReviewUrgency(record.conceptId, now),
    }))

    return withUrgency
      .filter(item => item.urgency >= t)
      .sort((a, b) => b.urgency - a.urgency)
      .map(item => item.record)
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
      const records = MasteryRecordSchema.array().parse(parsed)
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

let _instance: MasteryRegistry | null = null

export function initMasteryRegistry(): MasteryRegistry {
  if (!_instance) {
    _instance = new MasteryRegistry()
  }
  return _instance
}

export function getMasteryRegistry(): MasteryRegistry {
  if (!_instance) {
    throw new Error('MasteryRegistry not initialized. Call initMasteryRegistry() first.')
  }
  return _instance
}

export function hasMasteryRegistry(): boolean {
  return _instance !== null
}

export function resetMasteryRegistry(): void {
  _instance = null
}
