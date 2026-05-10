import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { z } from 'zod'
import { nanoid } from 'nanoid'

// ── Schemas ──

export const ReviewItemSchema = z.object({
  id: z.string(),
  type: z.enum(['distractor', 'example', 'paraphrase', 'variant', 'review-exercise']),
  content: z.string(),
  status: z.enum(['pending', 'approved', 'rejected', 'modified']),
  createdAt: z.string().datetime(),
  reviewedAt: z.string().datetime().nullable(),
  notes: z.string().optional(),
})

export type ReviewItem = z.infer<typeof ReviewItemSchema>

// ── ReviewPipeline Class ──

export class ReviewPipeline {
  private _items: ReviewItem[] = []

  addItem(type: ReviewItem['type'], content: string): ReviewItem {
    const item: ReviewItem = {
      id: nanoid(),
      type,
      content,
      status: 'pending',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    }
    this._items.push(item)
    return item
  }

  approve(id: string): boolean {
    const item = this._items.find(i => i.id === id)
    if (!item) return false
    item.status = 'approved'
    item.reviewedAt = new Date().toISOString()
    return true
  }

  reject(id: string, notes?: string): boolean {
    const item = this._items.find(i => i.id === id)
    if (!item) return false
    item.status = 'rejected'
    item.reviewedAt = new Date().toISOString()
    if (notes !== undefined) {
      item.notes = notes
    }
    return true
  }

  modify(id: string, content: string): boolean {
    const item = this._items.find(i => i.id === id)
    if (!item) return false
    item.content = content
    item.status = 'modified'
    item.reviewedAt = new Date().toISOString()
    return true
  }

  getPending(): ReviewItem[] {
    return this._items.filter(i => i.status === 'pending')
  }

  getAll(): ReviewItem[] {
    return [...this._items]
  }

  getStats(): { pending: number; approved: number; rejected: number; modified: number; total: number } {
    let pending = 0
    let approved = 0
    let rejected = 0
    let modified = 0
    for (const item of this._items) {
      switch (item.status) {
        case 'pending': pending++; break
        case 'approved': approved++; break
        case 'rejected': rejected++; break
        case 'modified': modified++; break
      }
    }
    return { pending, approved, rejected, modified, total: this._items.length }
  }

  save(filePath: string): void {
    const data = JSON.stringify(this._items, null, 2)
    const tmpPath = filePath + '.tmp'
    writeFileSync(tmpPath, data, 'utf-8')
    renameSync(tmpPath, filePath)
  }

  load(filePath: string): void {
    if (!existsSync(filePath)) return
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      const items = ReviewItemSchema.array().parse(parsed)
      this._items = items
    } catch {
      // Corrupted file — start fresh
      this._items = []
    }
  }
}

// ── Module-level singleton ──

let _instance: ReviewPipeline | null = null

export function initReviewPipeline(): ReviewPipeline {
  if (!_instance) {
    _instance = new ReviewPipeline()
  }
  return _instance
}

export function getReviewPipeline(): ReviewPipeline {
  if (!_instance) {
    throw new Error('ReviewPipeline not initialized. Call initReviewPipeline() first.')
  }
  return _instance
}

export function hasReviewPipeline(): boolean {
  return _instance !== null
}

export function resetReviewPipeline(): void {
  _instance = null
}
