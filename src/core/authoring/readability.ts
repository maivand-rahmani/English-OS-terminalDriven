import type { Lesson } from '../content/schemas.js'
import { loadManifest, loadLesson } from '../content/packs.js'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

export interface ReadabilityScore {
  averageWordsPerSentence: number
  averageSyllablesPerWord: number
  complexWordRatio: number
  readabilityIndex: number
  estimatedCefrLevel: string
}

export interface LessonReadabilityReport {
  lessonId: string
  explanationScore: ReadabilityScore
  exampleScores: ReadabilityScore[]
  exerciseScores: ReadabilityScore[]
  averageIndex: number
}

export interface PackReadabilityReport {
  packId: string
  lessons: LessonReadabilityReport[]
  packAverageIndex: number
}

const SENTENCE_BOUNDARY = /[.!?]+/
const WORD_SPLIT = /\s+/
const VOWEL_RUN = /[aeiou]+/gi
const NON_ALPHA = /[^a-z]/g

function countSentences(text: string): number {
  const trimmed = text.trim()
  if (trimmed.length === 0) return 0
  const parts = trimmed.split(SENTENCE_BOUNDARY).filter(s => s.trim().length > 0)
  return Math.max(1, parts.length)
}

function countWords(text: string): string[] {
  const trimmed = text.trim()
  if (trimmed.length === 0) return []
  return trimmed.split(WORD_SPLIT).filter(w => w.length > 0)
}

function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(NON_ALPHA, '')
  if (cleaned.length === 0) return 1

  const matches = cleaned.match(VOWEL_RUN)
  let count = matches !== null ? matches.length : 0

  if (count === 0) count = 1
  if (count > 7) count = 7
  return count
}

export function analyzeTextReadability(text: string): ReadabilityScore {
  const trimmed = text.trim()

  if (trimmed.length === 0) {
    return {
      averageWordsPerSentence: 0,
      averageSyllablesPerWord: 0,
      complexWordRatio: 0,
      readabilityIndex: 0,
      estimatedCefrLevel: 'A2',
    }
  }

  const words = countWords(trimmed)
  const totalWords = words.length
  const totalSentences = countSentences(trimmed)

  if (totalWords === 0) {
    return {
      averageWordsPerSentence: 0,
      averageSyllablesPerWord: 0,
      complexWordRatio: 0,
      readabilityIndex: 0,
      estimatedCefrLevel: 'A2',
    }
  }

  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0)
  const complexWords = words.filter(w => countSyllables(w) > 2).length

  const avgWordsPerSentence = totalWords / totalSentences
  const avgSyllablesPerWord = totalSyllables / totalWords
  const complexWordRatio = complexWords / totalWords

  const rawIndex = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord
  const readabilityIndex = Math.max(0, Math.min(100, rawIndex))

  let estimatedCefrLevel: string
  if (readabilityIndex > 80) {
    estimatedCefrLevel = 'A2'
  } else if (readabilityIndex > 60) {
    estimatedCefrLevel = 'B1'
  } else if (readabilityIndex > 40) {
    estimatedCefrLevel = 'B2'
  } else if (readabilityIndex > 20) {
    estimatedCefrLevel = 'C1'
  } else {
    estimatedCefrLevel = 'C2'
  }

  return {
    averageWordsPerSentence: Math.round(avgWordsPerSentence * 100) / 100,
    averageSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
    complexWordRatio: Math.round(complexWordRatio * 100) / 100,
    readabilityIndex: Math.round(readabilityIndex * 100) / 100,
    estimatedCefrLevel,
  }
}

export function analyzeLessonReadability(lesson: Lesson): LessonReadabilityReport {
  const explanationScore = analyzeTextReadability(lesson.explanation.english)

  const exampleScores = lesson.examples.map(ex => analyzeTextReadability(ex.english))

  const exerciseScores = lesson.exercises.map(ex => analyzeTextReadability(ex.prompt))

  const allScores: ReadabilityScore[] = [
    explanationScore,
    ...exampleScores,
    ...exerciseScores,
  ]

  const sumIndex = allScores.reduce((sum, s) => sum + s.readabilityIndex, 0)
  const averageIndex = allScores.length > 0 ? sumIndex / allScores.length : 0

  return {
    lessonId: lesson.id,
    explanationScore,
    exampleScores,
    exerciseScores,
    averageIndex: Math.round(averageIndex * 100) / 100,
  }
}

export function analyzePackReadability(packPath: string): PackReadabilityReport {
  const manifest = loadManifest(packPath)
  const tracksDir = join(packPath, 'lessons')

  let trackDirs: string[]
  try {
    trackDirs = readdirSync(tracksDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
  } catch {
    trackDirs = []
  }

  const lessonReports: LessonReadabilityReport[] = []

  for (const track of trackDirs) {
    const lessonDir = join(tracksDir, track)
    let lessonFiles: string[]
    try {
      lessonFiles = readdirSync(lessonDir).filter(f => f.endsWith('.json'))
    } catch {
      continue
    }

    for (const file of lessonFiles) {
      const lessonId = file.slice(0, -5)
      const lesson = loadLesson(packPath, lessonId)
      if (lesson !== null) {
        lessonReports.push(analyzeLessonReadability(lesson))
      }
    }
  }

  const packSumIndex = lessonReports.reduce((sum, r) => sum + r.averageIndex, 0)
  const packAvgIndex = lessonReports.length > 0 ? packSumIndex / lessonReports.length : 0

  return {
    packId: manifest.id,
    lessons: lessonReports,
    packAverageIndex: Math.round(packAvgIndex * 100) / 100,
  }
}
