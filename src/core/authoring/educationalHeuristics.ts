import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { LessonSchema, ContentPackManifestSchema, ResourceSchema } from '../content/schemas.js'
import type { Lesson, Resource, Exercise } from '../content/schemas.js'

// ── Types ──

export interface HeuristicCheck {
  id: string
  name: string
  passed: boolean
  severity: 'error' | 'warning' | 'info'
  message: string
  suggestion?: string
}

export interface HeuristicSummary {
  totalChecks: number
  passedChecks: number
  failedChecks: number
  warningCount: number
  overallScore: number
}

export interface PackHeuristicResult {
  packId: string
  lessons: Array<{
    lessonId: string
    results: HeuristicCheck[]
  }>
  summary: HeuristicSummary
}

// ── Constants ──

const VALID_TRACKS = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const

/** Pattern: `{track}/{subcategory}/{specific}` */
const CONCEPT_ID_PATTERN = /^(grammar|vocabulary|listening|speaking|writing)\/[a-z0-9-]+\/[a-z0-9-]+$/

const CEFR_LEVEL_ORDER: Record<string, number> = {
  A2: 0,
  B1: 1,
  B2: 2,
  C1: 3,
  C2: 4,
}

// ── Helpers ──

function pluraliseCount(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`)
}

/**
 * Count distinct exercise types in an exercise array.
 */
function countDistinctExerciseTypes(exercises: Exercise[]): number {
  const types = new Set(exercises.map(e => e.type))
  return types.size
}

/**
 * Check that exercises with a defined difficulty are in non-decreasing order.
 * Exercises without difficulty are skipped.
 */
function checkAscendingDifficulty(exercises: Exercise[]): { passed: boolean; message: string } {
  const difficulties = exercises
    .map((e, i) => ({ difficulty: e.difficulty, index: i }))
    .filter((d): d is { difficulty: number; index: number } => d.difficulty !== undefined)

  if (difficulties.length <= 1) {
    return { passed: true, message: 'Not enough exercises with defined difficulty to check progression' }
  }

  for (let i = 1; i < difficulties.length; i++) {
    if (difficulties[i].difficulty < difficulties[i - 1].difficulty) {
      return {
        passed: false,
        message: `Exercise at index ${difficulties[i].index} has difficulty ${difficulties[i].difficulty} which is lower than previous exercise difficulty ${difficulties[i - 1].difficulty}`,
      }
    }
  }

  return { passed: true, message: 'Exercise difficulties are in non-decreasing order' }
}

/**
 * Collect exercises with empty or too-short prompts.
 */
function findShortPromptExercises(exercises: Exercise[]): Exercise[] {
  return exercises.filter(e => !e.prompt || e.prompt.trim().length < 10)
}

/**
 * Collect exercises missing a non-empty answer.
 */
function findExercisesWithoutAnswer(exercises: Exercise[]): Exercise[] {
  return exercises.filter(e => {
    if (e.answer === undefined || e.answer === null) return true
    if (typeof e.answer === 'string') return e.answer.trim().length === 0
    if (Array.isArray(e.answer)) return e.answer.length === 0 || e.answer.every(a => a.trim().length === 0)
    return true
  })
}

/**
 * Check scaffolding: easy exercises (< 4) should have explanations; hard exercises (> 6) should have explanations.
 */
function checkScaffolding(
  exercises: Exercise[],
): { passed: boolean; message: string; suggestion?: string } {
  const issues: string[] = []

  for (const ex of exercises) {
    if (ex.difficulty === undefined) continue

    if (ex.difficulty < 4 && !ex.explanation) {
      issues.push(`Exercise "${ex.id}" (difficulty ${ex.difficulty}) is missing an explanation`)
    }

    if (ex.difficulty > 6 && !ex.explanation) {
      issues.push(`Exercise "${ex.id}" (difficulty ${ex.difficulty}) is missing an explanation or hint`)
    }
  }

  if (issues.length === 0) {
    return { passed: true, message: 'All exercises have appropriate scaffolding' }
  }

  return {
    passed: false,
    message: `${issues.length} ${pluraliseCount(issues.length, 'exercise lacks', 'exercises lack')} scaffolding: ${issues.join('; ')}`,
    suggestion: 'Add explanations for easy exercises (< 4) and explanations for hard exercises (> 6)',
  }
}

/**
 * Check that production task rubric items align with lesson concepts.
 */
function checkProductionAlignment(
  productionTask: Lesson['productionTask'],
  concepts: string[],
): { passed: boolean; message: string; suggestion?: string } {
  if (!productionTask) {
    return { passed: true, message: 'No production task defined — skipping alignment check' }
  }

  if (concepts.length === 0) {
    return {
      passed: false,
      message: 'Production task exists but lesson has no concepts to align with',
      suggestion: 'Define at least one concept for the lesson so the production task can be aligned',
    }
  }

  if (!productionTask.feedbackRubric || productionTask.feedbackRubric.length === 0) {
    return {
      passed: false,
      message: 'Production task has no rubric items to check alignment',
      suggestion: 'Add feedback rubric items to the production task that reference lesson concepts',
    }
  }

  const rubricText = productionTask.feedbackRubric.join(' ').toLowerCase()
  const matchingConcepts = concepts.filter(c => rubricText.includes(c.toLowerCase()))

  if (matchingConcepts.length === 0) {
    return {
      passed: false,
      message: `None of the ${concepts.length} lesson concepts appear in production task rubric items`,
      suggestion: 'Ensure rubric items reference lesson concepts (e.g., concept names in rubric criteria)',
    }
  }

  return {
    passed: true,
    message: `Production task rubric aligns with ${matchingConcepts.length} lesson concept${matchingConcepts.length > 1 ? 's' : ''}`,
  }
}

/**
 * Given a lesson level string ('A2', 'B1', etc.) return its numeric order index.
 */
function levelToIndex(level: string): number {
  return CEFR_LEVEL_ORDER[level] ?? -1
}

// ── checkHeuristics ──

/**
 * Run all 10 pedagogical heuristic checks on a parsed lesson object.
 *
 * The input should be parseable by `LessonSchema` (from `src/core/content/schemas.js`).
 * If parsing fails, a single error check is returned.
 *
 * Checks performed:
 *  1. has-learning-objectives   – checklist has ≥ 2 items
 *  2. explanation-example-ratio – long explanations need sufficient examples
 *  3. exercise-type-variety     – at least 2 distinct exercise types
 *  4. difficulty-progression    – exercise difficulties ascend or stay flat
 *  5. prompt-quality            – no empty or < 10 char prompts
 *  6. answer-presence           – every exercise has a non-empty answer
 *  7. scaffolding-check         – easy exercises have explanations, hard exercises have hints
 *  8. production-alignment      – rubric items reference lesson concepts
 *  9. resource-relevance        – referenced resources match lesson level (when data available)
 * 10. concept-clarity           – concept IDs match {track}/{subcategory}/{specific}
 */
export function checkHeuristics(lesson: unknown): HeuristicCheck[] {
  // ── Validate input ──
  const parseResult = LessonSchema.safeParse(lesson)
  if (!parseResult.success) {
    return [
      {
        id: 'parse-error',
        name: 'Lesson Schema Validation',
        passed: false,
        severity: 'error',
        message: `Lesson object failed schema validation: ${parseResult.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
        suggestion: 'Fix the schema violations listed in the error message',
      },
    ]
  }

  const l = parseResult.data
  const results: HeuristicCheck[] = []

  // ── 1. has-learning-objectives ──
  {
    const checklist = l.checklist ?? []
    const passed = checklist.length >= 2
    results.push({
      id: 'has-learning-objectives',
      name: 'Learning Objectives Present',
      passed,
      severity: passed ? 'info' : 'error',
      message: passed
        ? `Lesson has ${checklist.length} learning objective${checklist.length > 1 ? 's' : ''}`
        : `Lesson has ${checklist.length} checklist item${checklist.length !== 1 ? 's' : ''}; at least 2 required`,
      ...(passed ? {} : { suggestion: 'Add at least 2 checklist items that describe what the learner will achieve' }),
    })
  }

  // ── 2. explanation-example-ratio ──
  {
    const explanationLen = (l.explanation?.english ?? '').length
    const exampleCount = (l.examples ?? []).length
    const passed = !(explanationLen > 500 && exampleCount < 3)
    results.push({
      id: 'explanation-example-ratio',
      name: 'Explanation / Example Ratio',
      passed,
      severity: passed ? 'info' : 'warning',
      message: passed
        ? `Explanation (${explanationLen} chars) with ${exampleCount} example${exampleCount !== 1 ? 's' : ''} — ratio is acceptable`
        : `Explanation is ${explanationLen} characters but only ${exampleCount} example${exampleCount !== 1 ? 's' : ''} provided (minimum 3 recommended for long explanations)`,
      ...(passed ? {} : { suggestion: 'Add more examples to balance the long explanation, or shorten the explanation text' }),
    })
  }

  // ── 3. exercise-type-variety ──
  {
    const exercises = l.exercises ?? []
    const typeCount = countDistinctExerciseTypes(exercises)
    const passed = typeCount >= 2
    results.push({
      id: 'exercise-type-variety',
      name: 'Exercise Type Variety',
      passed,
      severity: passed ? 'info' : 'warning',
      message: passed
        ? `Lesson uses ${typeCount} different exercise type${typeCount > 1 ? 's' : ''}`
        : `Lesson only uses ${typeCount} exercise type${typeCount !== 1 ? 's' : ''} (${exercises[0]?.type ?? 'none'}); at least 2 recommended`,
      ...(passed ? {} : { suggestion: 'Mix exercise types (e.g., multiple-choice with fill-blank or rewrite) to engage different skills' }),
    })
  }

  // ── 4. difficulty-progression ──
  {
    const exercises = l.exercises ?? []
    const { passed, message } = checkAscendingDifficulty(exercises)
    results.push({
      id: 'difficulty-progression',
      name: 'Difficulty Progression',
      passed,
      severity: passed ? 'info' : 'warning',
      message,
      ...(passed ? {} : { suggestion: 'Order exercises from easiest to hardest so learners build confidence gradually' }),
    })
  }

  // ── 5. prompt-quality ──
  {
    const exercises = l.exercises ?? []
    const shortPromptExercises = findShortPromptExercises(exercises)
    const passed = shortPromptExercises.length === 0
    results.push({
      id: 'prompt-quality',
      name: 'Prompt Quality',
      passed,
      severity: passed ? 'info' : 'error',
      message: passed
        ? 'All exercise prompts are non-empty and at least 10 characters'
        : `${shortPromptExercises.length} ${pluraliseCount(shortPromptExercises.length, 'exercise has', 'exercises have')} an empty or too-short prompt (< 10 chars)`,
      ...(passed ? {} : { suggestion: `Review and expand prompts for: ${shortPromptExercises.map(e => e.id).join(', ')}` }),
    })
  }

  // ── 6. answer-presence ──
  {
    const exercises = l.exercises ?? []
    const missingAnswerExercises = findExercisesWithoutAnswer(exercises)
    const passed = missingAnswerExercises.length === 0
    results.push({
      id: 'answer-presence',
      name: 'Answer Presence',
      passed,
      severity: passed ? 'info' : 'error',
      message: passed
        ? 'All exercises have a non-empty answer defined'
        : `${missingAnswerExercises.length} ${pluraliseCount(missingAnswerExercises.length, 'exercise is', 'exercises are')} missing a non-empty answer`,
      ...(passed ? {} : { suggestion: `Define answers for: ${missingAnswerExercises.map(e => e.id).join(', ')}` }),
    })
  }

  // ── 7. scaffolding-check ──
  {
    const exercises = l.exercises ?? []
    const { passed, message, suggestion } = checkScaffolding(exercises)
    results.push({
      id: 'scaffolding-check',
      name: 'Exercise Scaffolding',
      passed,
      severity: passed ? 'info' : 'warning',
      message,
      ...(suggestion ? { suggestion } : {}),
    })
  }

  // ── 8. production-alignment ──
  {
    const { passed, message, suggestion } = checkProductionAlignment(l.productionTask, l.concepts ?? [])
    results.push({
      id: 'production-alignment',
      name: 'Production Task Alignment',
      passed,
      severity: passed ? 'info' : 'warning',
      message,
      ...(suggestion ? { suggestion } : {}),
    })
  }

  // ── 9. resource-relevance ──
  {
    const resources = l.resources ?? []
    const lessonLevel = l.level

    if (resources.length === 0) {
      results.push({
        id: 'resource-relevance',
        name: 'Resource Relevance',
        passed: true,
        severity: 'info',
        message: 'No external resources referenced in this lesson',
      })
    } else {
      // Without loading actual resource data we can only verify IDs are referenced.
      // A deeper check (level alignment) is done in checkPackHeuristics.
      results.push({
        id: 'resource-relevance',
        name: 'Resource Relevance',
        passed: true,
        severity: 'info',
        message: `Lesson references ${resources.length} resource${resources.length > 1 ? 's' : ''} — verify level alignment (${lessonLevel}) against actual resource data in checkPackHeuristics for full check`,
      })
    }
  }

  // ── 10. concept-clarity ──
  {
    const concepts = l.concepts ?? []
    const invalid = concepts.filter(c => !CONCEPT_ID_PATTERN.test(c))

    if (concepts.length === 0) {
      results.push({
        id: 'concept-clarity',
        name: 'Concept ID Clarity',
        passed: false,
        severity: 'warning',
        message: 'No concepts defined for this lesson',
        suggestion: 'Add at least one concept ID following the pattern: {track}/{subcategory}/{specific} (e.g., grammar/tenses/present-perfect)',
      })
    } else if (invalid.length > 0) {
      results.push({
        id: 'concept-clarity',
        name: 'Concept ID Clarity',
        passed: false,
        severity: 'error',
        message: `${invalid.length} concept ID${invalid.length > 1 ? 's' : ''} ${invalid.length > 1 ? 'do' : 'does'} not match the pattern {track}/{subcategory}/{specific}`,
        suggestion: `Fix concept IDs: ${invalid.join(', ')}. Expected format: grammar/tenses/present-perfect`,
      })
    } else {
      results.push({
        id: 'concept-clarity',
        name: 'Concept ID Clarity',
        passed: true,
        severity: 'info',
        message: `All ${concepts.length} concept ID${concepts.length > 1 ? 's' : ''} follow the {track}/{subcategory}/{specific} pattern`,
      })
    }
  }

  return results
}

// ── checkPackHeuristics ──

/**
 * Run all heuristic checks on every lesson inside a content pack directory.
 *
 * Pack structure expected:
 *   {packPath}/
 *     manifest.json
 *     lessons/{track}/{lessonId}.json
 *     resources/{type}/{resourceId}.json  (optional)
 *
 * This function loads the manifest, all lessons, and all resources,
 * runs `checkHeuristics` per lesson, enriches the resource-relevance
 * check with actual resource-level data, and produces a summary.
 */
export function checkPackHeuristics(packPath: string): PackHeuristicResult {
  // ── Load manifest ──
  const manifestPath = join(packPath, 'manifest.json')
  let packId: string
  try {
    const raw = readFileSync(manifestPath, 'utf-8')
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const manifest = ContentPackManifestSchema.parse(parsed)
    packId = manifest.id
  } catch {
    return {
      packId: 'unknown',
      lessons: [],
      summary: { totalChecks: 0, passedChecks: 0, failedChecks: 0, warningCount: 0, overallScore: 0 },
    }
  }

  // ── Load resources ──
  const resourcesMap = new Map<string, Resource>()
  const resourcesDir = join(packPath, 'resources')
  if (existsSync(resourcesDir)) {
    const typeDirs = readdirSync(resourcesDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)

    for (const typeDir of typeDirs) {
      const typeDirPath = join(resourcesDir, typeDir)
      let resourceFiles: string[]
      try {
        resourceFiles = readdirSync(typeDirPath).filter(f => f.endsWith('.json'))
      } catch {
        continue
      }
      for (const file of resourceFiles) {
        try {
          const raw = readFileSync(join(typeDirPath, file), 'utf-8')
          const resource = ResourceSchema.parse(JSON.parse(raw))
          resourcesMap.set(resource.id, resource)
        } catch {
        }
      }
    }
  }

  const lessonsDir = join(packPath, 'lessons')
  const lessonResults: Array<{ lessonId: string; results: HeuristicCheck[] }> = []

  if (!existsSync(lessonsDir)) {
    return {
      packId,
      lessons: [],
      summary: { totalChecks: 0, passedChecks: 0, failedChecks: 0, warningCount: 0, overallScore: 0 },
    }
  }

  const trackDirs = readdirSync(lessonsDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)

  for (const track of trackDirs) {
    const trackDir = join(lessonsDir, track)
    let lessonFiles: string[]
    try {
      lessonFiles = readdirSync(trackDir).filter(f => f.endsWith('.json'))
    } catch {
      continue
    }

    for (const file of lessonFiles) {
      const lessonPath = join(trackDir, file)
      try {
        const raw = readFileSync(lessonPath, 'utf-8')
        const parsed = JSON.parse(raw) as Record<string, unknown>
        const lesson = LessonSchema.parse(parsed)

        const results = checkHeuristics(lesson)

        const resourceIds = lesson.resources ?? []
        if (resourceIds.length > 0) {
          const lessonLevel = lesson.level
          const matchingResources = resourceIds.filter(id => {
            const res = resourcesMap.get(id)
            return res !== undefined && res.level === lessonLevel
          })

          const loadedResources = resourceIds.filter(id => resourcesMap.has(id))
          const levelAligned = matchingResources.length > 0

          const rrIndex = results.findIndex(r => r.id === 'resource-relevance')
          if (rrIndex !== -1) {
            if (!levelAligned && loadedResources.length > 0) {
              results[rrIndex] = {
                id: 'resource-relevance',
                name: 'Resource Relevance',
                passed: false,
                severity: 'warning',
                message: `None of the ${loadedResources.length} loaded resource${loadedResources.length > 1 ? 's' : ''} match the lesson level "${lessonLevel}"`,
                suggestion: 'Add resources at the same CEFR level as the lesson, or update existing resource levels',
              }
            } else if (levelAligned) {
              results[rrIndex] = {
                id: 'resource-relevance',
                name: 'Resource Relevance',
                passed: true,
                severity: 'info',
                message: `${matchingResources.length} resource${matchingResources.length > 1 ? 's' : ''} match${matchingResources.length === 1 ? 'es' : ''} the lesson level "${lessonLevel}"`,
              }
            } else {
              results[rrIndex] = {
                id: 'resource-relevance',
                name: 'Resource Relevance',
                passed: false,
                severity: 'warning',
                message: `Lesson references ${resourceIds.length} resource${resourceIds.length > 1 ? 's' : ''} but none were found in the pack's resources/ directory`,
                suggestion: 'Ensure referenced resources exist in the resources/ directory of the pack',
              }
            }
          }

          const orphanedIds = resourceIds.filter(id => !resourcesMap.has(id))
          if (orphanedIds.length > 0) {
            results.push({
              id: 'resource-existence',
              name: 'Resource Existence',
              passed: false,
              severity: 'error',
              message: `${orphanedIds.length} resource ID${orphanedIds.length > 1 ? 's' : ''} referenced but not found in pack: ${orphanedIds.join(', ')}`,
              suggestion: 'Add the missing resource files to the pack or remove the references from the lesson',
            })
          }
        }

        lessonResults.push({ lessonId: lesson.id, results })
      } catch {
      }
    }
  }

  // ── Compute summary ──
  let totalChecks = 0
  let passedChecks = 0
  let failedChecks = 0
  let warningCount = 0

  for (const lr of lessonResults) {
    for (const check of lr.results) {
      totalChecks++
      if (check.passed) {
        passedChecks++
      } else {
        failedChecks++
      }
      if (check.severity === 'warning') {
        warningCount++
      }
    }
  }

  const overallScore = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0

  return {
    packId,
    lessons: lessonResults,
    summary: {
      totalChecks,
      passedChecks,
      failedChecks,
      warningCount,
      overallScore,
    },
  }
}

// ── generateAuthorGuidelines ──

/**
 * Return a hardcoded markdown string containing authoring best practices
 * for English OS 2.0 content pack creators.
 *
 * Covers:
 *  - Lesson structure requirements
 *  - Minimum quality thresholds per template style
 *  - Concept ID naming conventions
 *  - Exercise type selection by track
 *  - Example quality criteria
 *  - Common pitfalls
 */
export function generateAuthorGuidelines(): string {
  return `# English OS 2.0 — Authoring Guidelines

## Lesson Structure Requirements

Every lesson \`*.json\` file must conform to the **LessonSchema**. The canonical lesson has these sections:

| Section          | Required | Description |
|------------------|----------|-------------|
| \`id\`            | ✓        | Unique lesson identifier (kebab-case) |
| \`title\`         | ✓        | Human-readable title |
| \`level\`         | ✓        | CEFR level: A2, B1, B2, C1, C2 |
| \`track\`         | ✓        | Skill track: grammar, vocabulary, listening, speaking, writing |
| \`estimatedMinutes\` | ✓    | Approximate completion time |
| \`explanation\`   | ✓        | Object with \`english\` (required) and \`russianHint\` (optional) |
| \`examples\`      | ✓        | Array of \`{ english, note? }\` — at least 3 recommended |
| \`checklist\`     | ✓        | Array of \`{ id, label, required }\` — at least 2 items |
| \`exercises\`     | ✓        | Array of Exercise objects — at least 5, ideally 6–8 |
| \`productionTask\`|          | Optional speaking/writing output task with \`feedbackRubric\` |
| \`concepts\`      |          | Array of concept IDs linking to the concept registry |
| \`resources\`     |          | Array of resource IDs linking to pack resources |
| \`prerequisites\` | ✓        | Array of lesson IDs that should be completed first |
| \`tags\`          | ✓        | Array of searchable tag strings |
| \`commonMistakes\`|          | Array of \`{ pattern, correction, explanation? }\` |

### Checklist Guidelines

- Learning objectives should be **action-oriented** and **specific**.
- Use \`required: true\` for core objectives and \`required: false\` for stretch goals.
- Minimum: **2 items**. Recommended: **3–5 items**.

### Explanation Guidelines

- Keep explanations **concise** — under 500 characters when possible.
- If the explanation exceeds 500 characters, provide **at least 3 examples** to support it.
- Use \`russianHint\` sparingly — only for genuine points of confusion for Russian speakers.

## Minimum Quality Thresholds

| Aspect                | Minimum        | Recommended     |
|-----------------------|----------------|-----------------|
| Exercises per lesson  | 5              | 6–8             |
| Exercise types        | 1              | 2–4             |
| Examples per lesson   | 3              | 4–6             |
| Checklist items       | 2              | 3–5             |
| Concepts per lesson   | 1              | 2–4             |
| Prompt length (chars) | 10             | 30+             |
| Difficulty levels     | 1              | 3+ distinct     |

### Difficulty Scale

| Range  | Label         | Description |
|--------|---------------|-------------|
| 1–3    | Easy          | Recall / recognition |
| 4–6    | Intermediate  | Application / comprehension |
| 7–8    | Hard          | Analysis / synthesis |
| 9–10   | Challenging   | Creative production / evaluation |

Exercises should **progress** from lower to higher difficulty within a lesson.

## Concept ID Naming Conventions

Concept IDs follow the pattern: \`{track}/{subcategory}/{specific}\`

### Examples

- \`grammar/tenses/present-perfect\`
- \`grammar/tenses/past-simple\`
- \`vocabulary/travel/directions\`
- \`vocabulary/work/emails\`
- \`listening/comprehension/gist\`
- \`listening/segmentation/phonemes\`
- \`speaking/fluency/monologue\`
- \`speaking/interaction/roleplay\`
- \`writing/formal/email\`
- \`writing/informal/diary\`

### Rules

1. All lowercase with hyphens separating words.
2. First segment must be a valid track: \`grammar\`, \`vocabulary\`, \`listening\`, \`speaking\`, \`writing\`.
3. Second segment is a subcategory (e.g., \`tenses\`, \`travel\`, \`comprehension\`).
4. Third segment is the specific concept name.
5. Concept IDs must be **unique** across the entire pack.

## Exercise Type Selection by Track

| Track        | Primary Types                          | Secondary Types               |
|--------------|----------------------------------------|-------------------------------|
| grammar      | multiple-choice, fill-blank, rewrite   | translate, free-answer        |
| vocabulary   | fill-blank, multiple-choice, translate | rewrite, free-answer          |
| listening    | multiple-choice, fill-blank            | shadowing, free-answer        |
| speaking     | monologue, free-answer                 | shadowing, translate          |
| writing      | writing, free-answer, rewrite          | translate, fill-blank         |

### Exercise Type Reference

| Type             | Purpose |
|------------------|---------|
| \`multiple-choice\` | Recognition — pick the correct option |
| \`fill-blank\`      | Recall — supply the missing word/phrase |
| \`rewrite\`         | Transformation — rewrite using a target structure |
| \`translate\`       | Bilingual — translate between languages |
| \`free-answer\`     | Open-ended — produce a free-form response |
| \`shadowing\`       | Pronunciation — repeat after audio |
| \`monologue\`       | Fluency — sustained speaking on a topic |
| \`writing\`         | Extended writing with rubric evaluation |

## Example Quality Criteria

Each example in the \`examples\` array should be:

1. **Authentic** — sounds natural, not contrived
2. **Contextual** — shows the target language in a realistic situation
3. **Annotated** — the optional \`note\` field explains why this example works
4. **Varied** — different contexts across examples (not the same pattern repeated)
5. **Level-appropriate** — vocabulary and grammar match the lesson CEFR level

### Example of a Good Example

\`\`\`json
{
  "english": "I have been learning English for three years.",
  "note": "Present perfect continuous — emphasizes the duration of an ongoing action"
}
\`\`\`

## Common Pitfalls

### 1. Missing Answers
Every exercise **must** have a non-empty \`answer\` field. For \`free-answer\` and \`monologue\` types, provide a model answer or scoring rubric as the answer.

### 2. Flat Difficulty
All exercises at the same difficulty level rob learners of a sense of progression. Always vary difficulty from easy → hard.

### 3. Orphan Resources
If a lesson references a resource by ID, that resource must exist in \`resources/{type}/{id}.json\`. Broken resource references break the learning experience.

### 4. Vague Prompts
\`"Complete the task"\` is not a useful prompt. Be specific: \`"Fill in the blank with the correct form of the verb in parentheses."\`

### 5. No Scaffolding
- Easy exercises (difficulty < 4) should include explanations so learners understand *why*.
- Hard exercises (difficulty > 6) need explanations or hints to guide the learner.

### 6. Checklist vs. Description
The checklist should list **learning objectives** (what the learner will be able to do), not a table of contents.

❌ Bad: "Explanation", "Exercises", "Production Task"
✅ Good: "Form the present perfect with have/has + past participle", "Use ever and never with present perfect questions"

### 7. Concept-registry Drift
Always verify that concept IDs exist in the concept registry. A typo in a concept ID (\`grammar/tenses/present-perfet\`) creates a broken link.

### 8. Production Task Without Rubric
Every production task must have a \`feedbackRubric\` array with at least 2 criteria. Rubric items should reference lesson concepts for traceability.

### 9. Resource-Level Mismatch
If a lesson is B1 but all attached resources are C1, learners will struggle. Ensure at least one resource matches the lesson's CEFR level.

### 10. Over-relying on Russian Hints
\`russianHint\` is a crutch, not a replacement for clear English explanations. Use it only for false-friend warnings or grammar points that are uniquely tricky for Russian speakers.

---

*Generated by English OS 2.0 Authoring Tools*
`
}
