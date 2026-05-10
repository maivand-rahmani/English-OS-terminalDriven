import * as fs from 'node:fs'
import * as path from 'node:path'
import { CefrLevelSchema, SkillTrackSchema, type CefrLevel, type SkillTrack } from '../schemas/common.js'
import { LessonSchema, type Lesson, type Exercise, type ProductionTask } from '../content/schemas.js'

// ── Types ──

export type TemplateStyle = 'minimal' | 'standard' | 'comprehensive'

export interface LessonTemplateParams {
  /** Skill track for the lesson */
  track: SkillTrack
  /** CEFR level (A2, B1, B2, C1, C2) */
  level: CefrLevel
  /** Concept path, e.g. "grammar/b1/present-perfect" */
  concept: string
  /** Optional override for the human-readable title */
  title?: string
  /** Template detail level (default: 'standard') */
  templateStyle?: TemplateStyle
}

// ── Constants ──

const LEVEL_DIFFICULTY_RANGES: Record<CefrLevel, [number, number]> = {
  A2: [2, 4],
  B1: [3, 5],
  B2: [4, 7],
  C1: [6, 9],
  C2: [8, 10],
}

const TEMPLATE_STYLE_MINUTES: Record<TemplateStyle, number> = {
  minimal: 15,
  standard: 25,
  comprehensive: 40,
}

const TEMPLATE_STYLE_EXAMPLE_COUNT: Record<TemplateStyle, number> = {
  minimal: 2,
  standard: 3,
  comprehensive: 5,
}

const TEMPLATE_STYLE_EXERCISE_COUNT: Record<TemplateStyle, number> = {
  minimal: 3,
  standard: 5,
  comprehensive: 8,
}

const EXERCISE_TYPES_BY_TRACK: Record<SkillTrack, readonly Exercise['type'][]> = {
  grammar: ['multiple-choice', 'fill-blank', 'rewrite'],
  vocabulary: ['multiple-choice', 'fill-blank', 'translate'],
  listening: ['fill-blank', 'free-answer'],
  speaking: ['shadowing', 'monologue'],
  writing: ['writing'],
}

const EXPLANATION_PLACEHOLDER: Record<SkillTrack, string> = {
  grammar: '[TODO: Write grammar explanation with rules and usage notes]',
  vocabulary: '[TODO: Write vocabulary explanation with word meanings and usage contexts]',
  listening: '[TODO: Write listening strategy and comprehension tips]',
  speaking: '[TODO: Write speaking tips with pronunciation and fluency guidance]',
  writing: '[TODO: Write writing guidance with structure and style notes]',
}

// ── Helpers ──

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function slugFromConcept(concept: string): string {
  const segments = concept.split('/')
  return segments[segments.length - 1] ?? concept
}

function buildTitle(concept: string, override?: string): string {
  if (override !== undefined && override.length > 0) return override
  const slug = slugFromConcept(concept)
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function pickExerciseType(track: SkillTrack): Exercise['type'] {
  const types = EXERCISE_TYPES_BY_TRACK[track]
  const idx = randomInt(0, types.length - 1)
  return types[idx] ?? types[0] ?? 'fill-blank'
}

function productionModeForTrack(track: SkillTrack): ProductionTask['mode'] {
  if (track === 'speaking') return 'speaking'
  if (track === 'writing') return 'writing'
  return 'writing'
}

function buildChecklist(
  track: SkillTrack,
  style: TemplateStyle,
  lessonId: string,
): Lesson['checklist'] {
  const base: Array<{ label: string; required: boolean }> = (() => {
    switch (track) {
      case 'grammar':
        return [
          { label: 'Understand the grammar rule and when to use it', required: true },
          { label: 'Complete all fill-in-the-blank exercises', required: true },
          { label: 'Rewrite sentences using the target structure', required: true },
          { label: 'Review common mistakes for this grammar point', required: false },
        ]
      case 'vocabulary':
        return [
          { label: 'Learn the new vocabulary items and their meanings', required: true },
          { label: 'Practice using words in example sentences', required: true },
          { label: 'Complete translation exercises', required: true },
          { label: 'Review word collocations and usage patterns', required: false },
        ]
      case 'listening':
        return [
          { label: 'Listen to the audio or watch the video', required: true },
          { label: 'Complete comprehension exercises', required: true },
          { label: 'Practice identifying key information', required: true },
          { label: 'Shadow the audio to improve recognition', required: false },
        ]
      case 'speaking':
        return [
          { label: 'Practice shadowing the example dialogue', required: true },
          { label: 'Complete the monologue task', required: true },
          { label: 'Record yourself and review fluency', required: true },
          { label: 'Check pronunciation of key words', required: false },
        ]
      case 'writing':
        return [
          { label: 'Review the writing task requirements', required: true },
          { label: 'Write your response using target structures', required: true },
          { label: 'Check grammar and spelling', required: true },
          { label: 'Review word choice and variety', required: false },
        ]
    }
  })()

  const items = style === 'minimal' ? base.slice(0, 3) : base
  return items.map((item, i) => ({
    id: `${lessonId}-chk-${i + 1}`,
    label: item.label,
    required: item.required,
  }))
}

// ── Main exports ──

/**
 * Create a lesson skeleton from template parameters.
 *
 * Auto-generates `id`, `title`, `estimatedMinutes`, examples, exercises,
 * production task (for standard/comprehensive), and checklist.
 *
 * @param params - Lesson template parameters
 * @returns A fully-formed `Lesson` object validated against `LessonSchema`
 */
export function generateLessonTemplate(params: LessonTemplateParams): Lesson {
  const { track, level, concept, title: titleOverride } = params
  const style: TemplateStyle = params.templateStyle ?? 'standard'
  const slug = slugFromConcept(concept)
  const levelLower = level.toLowerCase()
  const id = `${levelLower}-${track}-${slug}`
  const title = buildTitle(concept, titleOverride)
  const estimatedMinutes = TEMPLATE_STYLE_MINUTES[style]
  const [diffMin, diffMax] = LEVEL_DIFFICULTY_RANGES[level]
  const exerciseCount = TEMPLATE_STYLE_EXERCISE_COUNT[style]
  const exampleCount = TEMPLATE_STYLE_EXAMPLE_COUNT[style]

  const examples: Lesson['examples'] = Array.from({ length: exampleCount }, (_, i) => ({
    english: `[TODO: Example ${i + 1}]`,
    note: `[TODO: Add note for example ${i + 1}]`,
  }))

  const exercises: Exercise[] = Array.from({ length: exerciseCount }, (_, i) => {
    const type = pickExerciseType(track)
    return {
      id: `${id}-ex-${i + 1}`,
      type,
      prompt: '[TODO: Write prompt]',
      answer: '',
      explanation: '',
      difficulty: randomInt(diffMin, diffMax),
    }
  })

  const addProduction = style === 'standard' || style === 'comprehensive'

  const lesson: Lesson = {
    id,
    title,
    level,
    track,
    estimatedMinutes,
    tags: [track, levelLower, slug],
    concepts: [concept],
    resources: [],
    prerequisites: [],
    explanation: {
      english: EXPLANATION_PLACEHOLDER[track],
    },
    examples,
    checklist: buildChecklist(track, style, id),
    exercises,
    ...(addProduction
      ? {
          productionTask: {
            id: `${id}-production`,
            mode: productionModeForTrack(track),
            prompt: `[TODO: Write ${track} production task prompt]`,
            feedbackRubric: ['[TODO: Add rubric criteria]'],
          } satisfies ProductionTask,
        }
      : {}),
  }

  return LessonSchema.parse(lesson)
}

/**
 * Format a lesson as printable text for CLI preview.
 *
 * Produces a structured markdown-like representation with header, difficulty,
 * explanation, examples, exercises, production task, and checklist.
 * Never throws — returns an error message string on failure.
 *
 * @param lesson - The lesson to preview
 * @returns A multi-line formatted string
 */
export function previewLesson(lesson: Lesson): string {
  try {
    const lines: string[] = []

    const safeTitle = lesson.title ?? 'Untitled Lesson'
    const safeLevel = lesson.level ?? 'N/A'
    const safeTrack = lesson.track ?? 'unknown'
    lines.push(`# ${safeTitle} (${safeLevel}, ${safeTrack})`)
    lines.push('---')
    lines.push('')

    const diff = lesson.exercises?.[0]?.difficulty ?? 'N/A'
    const estTime = lesson.estimatedMinutes ?? '?'
    lines.push(`Difficulty: ${diff} | Estimated time: ${estTime} min`)
    lines.push('')

    lines.push('## Explanation')
    lines.push('')
    lines.push(lesson.explanation?.english ?? '[No explanation provided]')
    lines.push('')

    const examples = lesson.examples
    if (examples !== undefined && examples.length > 0) {
      lines.push('## Examples')
      lines.push('')
      for (let i = 0; i < examples.length; i++) {
        const ex = examples[i]
        if (ex !== undefined) {
          lines.push(`${i + 1}. - ${ex.english}`)
          if (ex.note !== undefined && ex.note.length > 0) {
            lines.push(`   _Note: ${ex.note}_`)
          }
        }
      }
      lines.push('')
    }

    const exercises = lesson.exercises
    if (exercises !== undefined && exercises.length > 0) {
      lines.push('## Exercises')
      lines.push('')
      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i]
        if (ex !== undefined) {
          lines.push(`${i + 1}. [${ex.type}] ${ex.prompt}`)
        }
      }
      lines.push('')
    }

    const pt = lesson.productionTask
    if (pt !== undefined) {
      lines.push('## Production Task')
      lines.push('')
      lines.push(`Mode: ${pt.mode}`)
      lines.push(`Prompt: ${pt.prompt}`)
      if (pt.minWords !== undefined) {
        lines.push(`Min words: ${pt.minWords}`)
      }
      if (pt.minSeconds !== undefined) {
        lines.push(`Min seconds: ${pt.minSeconds}`)
      }
      if (pt.feedbackRubric !== undefined && pt.feedbackRubric.length > 0) {
        lines.push('Rubric:')
        for (const item of pt.feedbackRubric) {
          lines.push(`  - ${item}`)
        }
      }
      lines.push('')
    }

    const checklist = lesson.checklist
    if (checklist !== undefined && checklist.length > 0) {
      lines.push('## Checklist')
      lines.push('')
      for (const item of checklist) {
        const prefix = item.required ? '[ ]' : '[ ] (optional)'
        lines.push(`${prefix} ${item.label}`)
      }
      lines.push('')
    }

    return lines.join('\n')
  } catch {
    return `Error: Could not preview lesson "${lesson.id}"`
  }
}

/**
 * Write lesson as a JSON file to `{outputDir}/{lesson.track}/{lesson.id}.json`.
 * Creates intermediate directories if they do not exist.
 * Validates the lesson against `LessonSchema` before writing.
 *
 * @param lesson - The lesson to persist
 * @param outputDir - Root output directory
 * @returns The absolute file path written
 */
export function saveLessonFile(lesson: Lesson, outputDir: string): string {
  const validated = LessonSchema.parse(lesson)
  const dir = path.join(outputDir, validated.track)
  const filePath = path.join(dir, `${validated.id}.json`)

  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(validated, null, 2), 'utf-8')

  return filePath
}

/**
 * Write lesson as a readable `.md` file to `{outputDir}/{lesson.id}.md` for human review.
 * Uses `previewLesson` to generate the markdown content.
 * Creates the output directory if it does not exist.
 *
 * @param lesson - The lesson to save
 * @param outputDir - Output directory for the markdown file
 * @returns The absolute file path written
 */
export function saveLessonAsMarkdown(lesson: Lesson, outputDir: string): string {
  const validated = LessonSchema.parse(lesson)
  const mdContent = previewLesson(validated)
  const filePath = path.join(outputDir, `${validated.id}.md`)

  fs.mkdirSync(outputDir, { recursive: true })
  fs.writeFileSync(filePath, mdContent, 'utf-8')

  return filePath
}
