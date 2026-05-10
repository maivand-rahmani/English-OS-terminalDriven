import type { Lesson, Resource, Exercise } from '../content/schemas.js'

export interface DuplicateExercise {
  lessonId: string
  exerciseIdA: string
  exerciseIdB: string
  similarity: number
}

export interface DuplicateLesson {
  lessonA: string
  lessonB: string
  reason: 'same-title' | 'same-concepts'
  similarity: number
}

export interface DuplicateResource {
  resourceA: string
  resourceB: string
  reason: 'same-url' | 'similar-title'
  similarity: number
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length

  let prev: number[] = new Array<number>(n + 1)
  let curr: number[] = new Array<number>(n + 1)

  for (let j = 0; j <= n; j++) {
    prev[j] = j
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      )
    }
    const tmp = prev
    prev = curr
    curr = tmp
  }

  return prev[n]
}

function similarity(a: string, b: string): number {
  if (a === b) return 1
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  const dist = levenshtein(a, b)
  return 1 - dist / maxLen
}

export function findDuplicateExercises(lessons: Lesson[]): DuplicateExercise[] {
  const results: DuplicateExercise[] = []

  type Entry = { lessonId: string; exercise: Exercise }
  const all: Entry[] = []
  for (const lesson of lessons) {
    for (const exercise of lesson.exercises) {
      all.push({ lessonId: lesson.id, exercise })
    }
  }

  const seen = new Set<string>()

  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const sim = similarity(all[i].exercise.prompt, all[j].exercise.prompt)
      if (sim > 0.85) {
        const keyA = `${all[i].lessonId}:${all[i].exercise.id}`
        const keyB = `${all[j].lessonId}:${all[j].exercise.id}`
        const pairKey = [keyA, keyB].sort().join('::')
        if (seen.has(pairKey)) continue
        seen.add(pairKey)

        results.push({
          lessonId: all[i].lessonId,
          exerciseIdA: all[i].exercise.id,
          exerciseIdB: all[j].exercise.id,
          similarity: Math.round(sim * 100) / 100,
        })
      }
    }
  }

  return results
}

export function findDuplicateLessons(lessons: Lesson[]): DuplicateLesson[] {
  const results: DuplicateLesson[] = []

  for (let i = 0; i < lessons.length; i++) {
    for (let j = i + 1; j < lessons.length; j++) {
      const titleSim = similarity(
        lessons[i].title.toLowerCase(),
        lessons[j].title.toLowerCase(),
      )
      if (titleSim > 0.85) {
        results.push({
          lessonA: lessons[i].id,
          lessonB: lessons[j].id,
          reason: 'same-title',
          similarity: Math.round(titleSim * 100) / 100,
        })
        continue
      }

      const conceptsA = [...lessons[i].concepts].sort()
      const conceptsB = [...lessons[j].concepts].sort()

      if (
        conceptsA.length > 0 &&
        conceptsA.length === conceptsB.length
      ) {
        let identical = true
        for (let k = 0; k < conceptsA.length; k++) {
          if (conceptsA[k] !== conceptsB[k]) {
            identical = false
            break
          }
        }
        if (identical) {
          results.push({
            lessonA: lessons[i].id,
            lessonB: lessons[j].id,
            reason: 'same-concepts',
            similarity: 1,
          })
        }
      }
    }
  }

  return results
}

export function findDuplicateResources(resources: Resource[]): DuplicateResource[] {
  const results: DuplicateResource[] = []

  for (let i = 0; i < resources.length; i++) {
    for (let j = i + 1; j < resources.length; j++) {
      const urlA = resources[i].url
      const urlB = resources[j].url
      if (urlA !== undefined && urlB !== undefined && urlA === urlB) {
        results.push({
          resourceA: resources[i].id,
          resourceB: resources[j].id,
          reason: 'same-url',
          similarity: 1,
        })
        continue
      }

      const titleSim = similarity(
        resources[i].title.toLowerCase(),
        resources[j].title.toLowerCase(),
      )
      if (titleSim > 0.85) {
        results.push({
          resourceA: resources[i].id,
          resourceB: resources[j].id,
          reason: 'similar-title',
          similarity: Math.round(titleSim * 100) / 100,
        })
      }
    }
  }

  return results
}
