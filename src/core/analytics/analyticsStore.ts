import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { z } from 'zod'
import { DailySnapshotSchema, WeeklyAggregateSchema } from './schemas.js'
import type { DailySnapshot, WeeklyAggregate } from './schemas.js'

// In-memory time-series store with file persistence
export class AnalyticsStore {
  private _snapshots: DailySnapshot[] = []
  private _weeklyAggregates: WeeklyAggregate[] = []
  private _loaded = false

  get isLoaded(): boolean { return this._loaded }
  get snapshotCount(): number { return this._snapshots.length }
  get weeklyCount(): number { return this._weeklyAggregates.length }

  addSnapshot(snapshot: DailySnapshot): void {
    this._snapshots.push(snapshot)
  }

  getSnapshots(from?: string, to?: string): DailySnapshot[] {
    let filtered = this._snapshots
    if (from) filtered = filtered.filter(s => s.date >= from)
    if (to) filtered = filtered.filter(s => s.date <= to)
    return filtered.sort((a, b) => a.date.localeCompare(b.date))
  }

  getLatestSnapshot(): DailySnapshot | undefined {
    return this._snapshots.length > 0
      ? this._snapshots[this._snapshots.length - 1]
      : undefined
  }

  addWeeklyAggregate(aggregate: WeeklyAggregate): void {
    this._weeklyAggregates.push(aggregate)
  }

  getWeeklyAggregates(limit?: number): WeeklyAggregate[] {
    const sorted = [...this._weeklyAggregates].sort((a, b) => b.weekStart.localeCompare(a.weekStart))
    return limit ? sorted.slice(0, limit) : sorted
  }

  getLatestWeeklyAggregate(): WeeklyAggregate | undefined {
    return this._weeklyAggregates.length > 0
      ? this._weeklyAggregates[this._weeklyAggregates.length - 1]
      : undefined
  }

  save(filePath: string): void {
    const data = {
      version: 1,
      snapshots: this._snapshots,
      weeklyAggregates: this._weeklyAggregates,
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
        snapshots: z.array(DailySnapshotSchema),
        weeklyAggregates: z.array(WeeklyAggregateSchema),
      })
      const validated = schema.parse(parsed)
      this._snapshots = validated.snapshots
      this._weeklyAggregates = validated.weeklyAggregates
      this._loaded = true
    } catch {
      // Corrupt file — start fresh
      this._snapshots = []
      this._weeklyAggregates = []
    }
  }
}

// Module-level singleton
let _instance: AnalyticsStore | null = null

export function initAnalyticsStore(): AnalyticsStore {
  if (!_instance) _instance = new AnalyticsStore()
  return _instance
}

export function getAnalyticsStore(): AnalyticsStore {
  if (!_instance) throw new Error('AnalyticsStore not initialized. Call initAnalyticsStore() first.')
  return _instance
}

export function hasAnalyticsStore(): boolean {
  return _instance !== null
}

export function resetAnalyticsStore(): void {
  _instance = null
}
