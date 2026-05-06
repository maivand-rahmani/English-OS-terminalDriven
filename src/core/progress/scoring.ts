import { nanoid } from 'nanoid'
import type { SkillTrack } from '../schemas/common.js'
import type { ScoreEvent, Progress } from '../schemas/progress.js'

export function applyDelta(score: number, delta: number): number {
  const raw = score + delta
  if (raw < 0) return 0
  if (raw > 100) return 100
  return raw
}

export function createScoreEvent(
  skill: SkillTrack,
  delta: number,
  reason: string,
  source: ScoreEvent['source'],
): ScoreEvent {
  return {
    id: nanoid(),
    date: new Date().toISOString(),
    skill,
    delta,
    reason,
    source,
  }
}

export function recordScoreEvent(progress: Progress, event: ScoreEvent): Progress {
  return {
    ...progress,
    skillScores: {
      ...progress.skillScores,
      [event.skill]: applyDelta(progress.skillScores[event.skill], event.delta),
    },
    scoreEvents: [...progress.scoreEvents, event],
  }
}

export function recordLessonCompletion(progress: Progress, lessonId: string, track: SkillTrack): Progress {
  const event = createScoreEvent(track, 3, `Lesson completed: ${lessonId}`, 'lesson')
  const updated = recordScoreEvent(progress, event)
  if (updated.completedTopics.includes(lessonId)) {
    return updated
  }
  return {
    ...updated,
    completedTopics: [...updated.completedTopics, lessonId],
  }
}

export function recordExerciseAttempt(progress: Progress, correct: boolean, track: SkillTrack): Progress {
  const delta = correct ? 2 : -1
  const reason = correct ? 'Correct exercise answer' : 'Incorrect exercise answer'
  const event = createScoreEvent(track, delta, reason, 'practice')
  return recordScoreEvent(progress, event)
}

export function recordOutputCompletion(
  progress: Progress,
  track: SkillTrack,
  type: 'speaking' | 'writing',
): Progress {
  const event = createScoreEvent(track, 5, `${type} output completed`, type)
  return recordScoreEvent(progress, event)
}

export function recordReviewCompletion(progress: Progress, mistakesResolved: number): Progress {
  const delta = 2 * mistakesResolved
  const reason = `Review completed: ${mistakesResolved} mistakes resolved`
  const tracks: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']

  let current = progress
  for (const track of tracks) {
    const event = createScoreEvent(track, delta, reason, 'review')
    current = recordScoreEvent(current, event)
  }
  return current
}

export function applyMistakePenalty(
  progress: Progress,
  track: SkillTrack,
  severity: 'low' | 'medium' | 'high',
): Progress {
  const deltaMap: Record<'low' | 'medium' | 'high', number> = { low: -1, medium: -2, high: -3 }
  const delta = deltaMap[severity]
  const event = createScoreEvent(track, delta, `Mistake penalty: ${severity} severity`, 'manual-log')
  return recordScoreEvent(progress, event)
}
