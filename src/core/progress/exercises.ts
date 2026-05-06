import type { Exercise } from '../content/schemas.js'
import type { SkillTrack } from '../schemas/common.js'

export interface ExerciseResult {
  exerciseId: string
  correct: boolean
  track: SkillTrack
  lessonId: string
}

export interface CheckAnswerResult {
  correct: boolean
  expected: string[]
  explanation: string | undefined
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ')
}

function normalizePunctuation(s: string): string {
  return normalize(s).replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ')
}

function hasMultipleWords(s: string): boolean {
  return s.split(/\s+/).length > 1
}

/**
 * Check if `short` appears as a complete word within `long`.
 * E.g. 'go' appears in 'lets go now' but not in 'have gone'.
 */
function isWordContained(short: string, long: string): boolean {
  const escaped = short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b${escaped}\\b`).test(long)
}

export function checkAnswer(exercise: Exercise, userAnswer: string): CheckAnswerResult {
  if (!exercise.answer) {
    return { correct: true, expected: [], explanation: exercise.explanation }
  }

  const answers: string[] = Array.isArray(exercise.answer) ? exercise.answer : [exercise.answer]
  const normalizedUser = normalizePunctuation(userAnswer)
  const normalizedExpected = answers.map((a) => normalizePunctuation(a))

  const exact = normalizedExpected.some((expected) => expected === normalizedUser)
  if (exact) {
    return { correct: true, expected: answers, explanation: exercise.explanation }
  }

  // Fuzzy: multi-word answers can be matched by word-boundary containment
  const fuzzy = normalizedExpected.some((expected) => {
    if (expected === normalizedUser) return true
    if (!hasMultipleWords(expected) && !hasMultipleWords(normalizedUser)) {
      return false
    }
    return isWordContained(normalizedUser, expected) || isWordContained(expected, normalizedUser)
  })

  return {
    correct: fuzzy,
    expected: answers,
    explanation: exercise.explanation,
  }
}

export function scoreRound(
  correct: boolean,
  streak: number,
): { delta: number; reason: string } {
  if (correct) {
    const bonus = Math.min(streak, 5)
    return { delta: 1 + bonus, reason: `Correct answer (streak ${streak})` }
  }
  return { delta: -1, reason: 'Incorrect answer' }
}

export function selectExercisesForSession(
  allExercises: Array<{ exercise: Exercise; lessonId: string; lessonTitle: string }>,
  count = 5,
): Array<{ exercise: Exercise; lessonId: string; lessonTitle: string }> {
  const shuffled = [...allExercises].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}
