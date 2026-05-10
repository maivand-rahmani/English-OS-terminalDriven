import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { z } from 'zod'
import { initSM2Card, gradeRecall, isSM2Due } from './sm2.js'
import type { SM2Card, QualityGrade } from './sm2.js'

export class SM2Scheduler {
  private _cards = new Map<string, SM2Card>()

  get(conceptId: string): SM2Card | undefined {
    return this._cards.get(conceptId)
  }

  getAll(): SM2Card[] {
    return Array.from(this._cards.values())
  }

  has(conceptId: string): boolean {
    return this._cards.has(conceptId)
  }

  initCard(conceptId: string): void {
    if (!this._cards.has(conceptId)) {
      this._cards.set(conceptId, initSM2Card(conceptId))
    }
  }

  recordReview(conceptId: string, quality: QualityGrade, now?: Date): SM2Card {
    const existing = this._cards.get(conceptId)
    const card = existing ?? initSM2Card(conceptId)
    const updated = gradeRecall(card, quality, now)
    this._cards.set(conceptId, updated)
    return updated
  }

  getDueCards(now?: Date): SM2Card[] {
    return this.getAll()
      .filter(card => isSM2Due(card, now))
      .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime())
  }

  getDueConcepts(now?: Date): string[] {
    return this.getDueCards(now).map(c => c.conceptId)
  }

  getReviewQueue(limit?: number, now?: Date): SM2Card[] {
    const due = this.getDueCards(now)
    return limit ? due.slice(0, limit) : due
  }

  getTodayReviewCount(now?: Date): number {
    return this.getDueCards(now).length
  }

  getCardCount(): number {
    return this._cards.size
  }

  save(filePath: string): void {
    const data = {
      version: 1,
      cards: this.getAll().map(c => ({
        conceptId: c.conceptId,
        ef: c.ef,
        interval: c.interval,
        repetitions: c.repetitions,
        nextReviewAt: c.nextReviewAt,
        lastReviewAt: c.lastReviewAt,
        lastQuality: c.lastQuality,
      })),
    }
    const tmpPath = filePath + '.tmp'
    writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8')
    renameSync(tmpPath, filePath)
  }

  load(filePath: string): void {
    if (!existsSync(filePath)) return
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      const schema = z.object({
        version: z.number(),
        cards: z.array(z.object({
          conceptId: z.string(),
          ef: z.number().min(1.3),
          interval: z.number().int().min(0),
          repetitions: z.number().int().min(0),
          nextReviewAt: z.string(),
          lastReviewAt: z.string().nullable(),
          lastQuality: z.number().int().min(0).max(5).nullable(),
        })),
      })
      const validated = schema.parse(parsed)
      this._cards.clear()
      for (const c of validated.cards) {
        this._cards.set(c.conceptId, c as SM2Card)
      }
    } catch {
      this._cards.clear()
    }
  }
}

let _instance: SM2Scheduler | null = null

export function initSM2Scheduler(): SM2Scheduler {
  if (!_instance) _instance = new SM2Scheduler()
  return _instance
}

export function getSM2Scheduler(): SM2Scheduler {
  if (!_instance) throw new Error('SM2Scheduler not initialized. Call initSM2Scheduler() first.')
  return _instance
}

export function hasSM2Scheduler(): boolean {
  return _instance !== null
}

export function resetSM2Scheduler(): void {
  _instance = null
}
