import type {
  Exercise,
  PracticeEvaluationMode,
  PracticeMode,
} from '../content/schemas.js'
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

export interface ExerciseWithLesson {
  exercise: Exercise
  lessonId: string
  lessonTitle: string
}

const MODE_ORDER: PracticeMode[] = ['fill_blank', 'choice', 'rewrite', 'translate', 'express']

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

function splitInlineOptions(text: string): string[] {
  const normalized = text.replace(/\s+or\s+/gi, ', ')
  return normalized
    .split(',')
    .map((part) => part.trim().replace(/[.]+$/g, ''))
    .filter(Boolean)
}

export function checkAnswer(exercise: Exercise, userAnswer: string): CheckAnswerResult {
  const answers = getExerciseExpectedAnswers(exercise)
  if (answers.length === 0) {
    return { correct: true, expected: [], explanation: exercise.explanation }
  }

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

export function getExerciseEvaluationMode(exercise: Exercise): PracticeEvaluationMode {
  if (exercise.evaluationMode) {
    return exercise.evaluationMode
  }

  if (exercise.answer === 'Open response') {
    return 'self-check'
  }

  switch (exercise.type) {
    case 'free-answer':
    case 'shadowing':
    case 'monologue':
    case 'writing':
      return 'self-check'
    default:
      return 'auto'
  }
}

export function getExerciseExpectedAnswers(exercise: Exercise): string[] {
  if (exercise.expectedAnswers && exercise.expectedAnswers.length > 0) {
    return exercise.expectedAnswers
  }

  if (!exercise.answer || exercise.answer === 'Open response') {
    return []
  }

  return Array.isArray(exercise.answer) ? exercise.answer : [exercise.answer]
}

export function getExerciseOptions(exercise: Exercise): string[] {
  if (exercise.type !== 'multiple-choice') {
    return []
  }

  if (Array.isArray(exercise.answer)) {
    return exercise.answer
  }

  const colonIndex = exercise.prompt.lastIndexOf(':')
  if (colonIndex === -1) {
    return []
  }

  const tail = exercise.prompt.slice(colonIndex + 1).trim()
  const options = splitInlineOptions(tail)
  if (options.length >= 2) {
    return options
  }

  return []
}

export function getExerciseDisplayPrompt(exercise: Exercise): string {
  if (exercise.type !== 'multiple-choice') {
    return exercise.prompt
  }

  if (getExerciseOptions(exercise).length === 0) {
    return exercise.prompt
  }

  const colonIndex = exercise.prompt.lastIndexOf(':')
  if (colonIndex === -1) {
    return exercise.prompt
  }

  const stem = exercise.prompt.slice(0, colonIndex).trim()
  if (!stem) {
    return exercise.prompt
  }

  return /[.!?]$/.test(stem) ? stem : `${stem}.`
}

export function getExercisePracticeModes(exercise: Exercise): PracticeMode[] {
  if (exercise.practiceModes && exercise.practiceModes.length > 0) {
    return exercise.practiceModes
  }

  switch (exercise.type) {
    case 'fill-blank':
      return ['fill_blank']
    case 'multiple-choice':
      return ['choice']
    case 'rewrite':
      return ['rewrite']
    case 'translate':
      return ['translate']
    case 'free-answer':
      return ['express']
    default:
      return []
  }
}

export function supportsQuickPractice(exercise: Exercise): boolean {
  return getExercisePracticeModes(exercise).length > 0
}

export function supportsPracticeMode(exercise: Exercise, mode: PracticeMode): boolean {
  return getExercisePracticeModes(exercise).includes(mode)
}

export function recommendPracticeMode(exercises: Exercise[]): PracticeMode | null {
  const counts = countExercisesByMode(exercises)
  for (const mode of MODE_ORDER) {
    if ((counts[mode] ?? 0) > 0) {
      return mode
    }
  }
  return null
}

export function countExercisesByMode(exercises: Exercise[]): Record<PracticeMode, number> {
  const counts: Record<PracticeMode, number> = {
    fill_blank: 0,
    choice: 0,
    rewrite: 0,
    translate: 0,
    express: 0,
  }

  for (const exercise of exercises) {
    for (const mode of getExercisePracticeModes(exercise)) {
      counts[mode] += 1
    }
  }

  return counts
}

export function selectExercisesForSession(
  allExercises: ExerciseWithLesson[],
  count = 5,
  options?: { mode?: PracticeMode },
): ExerciseWithLesson[] {
  const filtered = options?.mode
    ? allExercises.filter(({ exercise }) => supportsPracticeMode(exercise, options.mode!))
    : allExercises.filter(({ exercise }) => supportsQuickPractice(exercise))

  const shuffled = [...filtered].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}
