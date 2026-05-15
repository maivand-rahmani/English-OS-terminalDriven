import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, Text } from 'ink'
import {
  EmptyState,
  Panel,
  type RunningProcess,
  useInputInScope,
  useTheme,
  StepFlow,
  type StepContext,
  type Step,
  ListSelect,
  type ListSelectItem,
  RadioList,
  type RadioListOption,
  NumberInput,
  useRegisterActions,
  useActiveActions,
  useShellSuspension,
  type Action,
} from 'runeframe'
import type { Key } from 'ink'
import { createCliProcessRunner } from '../commandRunner.js'
import { useAppData } from '../context/index.js'
import {
  consumeProtocolBuffer,
  type ExerciseBlock,
  type InputMode,
  type ResultBlock,
  type SummaryBlock,
} from './practiceProtocol.js'
import type {
  Lesson,
  LessonExercise,
  PracticeEvaluationMode,
  PracticeMode,
  SkillTrack,
} from '../types.js'

const SKILL_TRACKS: Array<{ key: SkillTrack; name: string }> = [
  { key: 'grammar', name: 'Grammar' },
  { key: 'vocabulary', name: 'Vocabulary' },
  { key: 'listening', name: 'Listening' },
  { key: 'speaking', name: 'Speaking' },
  { key: 'writing', name: 'Writing' },
]

const PRACTICE_MODES: Array<{
  key: PracticeMode
  title: string
  description: string
  evaluation: PracticeEvaluationMode | 'mixed'
}> = [
  { key: 'fill_blank', title: 'Fill the Blank', description: 'Short controlled recall drills.', evaluation: 'auto' },
  { key: 'choice', title: 'Choose the Best Answer', description: 'Recognition and discrimination practice.', evaluation: 'auto' },
  { key: 'rewrite', title: 'Rewrite Naturally', description: 'Repair and transform awkward sentences.', evaluation: 'mixed' },
  { key: 'translate', title: 'Quick Translate', description: 'Controlled bilingual production.', evaluation: 'auto' },
  { key: 'express', title: 'Short Response', description: 'Short guided production with self-check.', evaluation: 'self-check' },
]

const COUNT_OPTIONS = [5, 10, 15, 25] as const

type SessionStatus = 'starting' | 'exercise' | 'feedback' | 'complete' | 'error'

interface SessionDisplay {
  status: SessionStatus
  exercise: ExerciseBlock | null
  result: ResultBlock | null
  summary: SummaryBlock | null
  current: number
  total: number
  inputMode: InputMode
  error?: string
}

function modeTitle(mode: PracticeMode | null): string {
  return PRACTICE_MODES.find((item) => item.key === mode)?.title ?? 'Practice'
}

function modeDescription(mode: PracticeMode | null): string {
  return PRACTICE_MODES.find((item) => item.key === mode)?.description ?? ''
}

function modeEvaluationLabel(stats: { total: number; auto: number; selfCheck: number }): string {
  if (stats.total === 0) {
    return 'unavailable'
  }

  if (stats.auto === stats.total) {
    return 'auto'
  }

  if (stats.selfCheck === stats.total) {
    return 'self-check'
  }

  return `${stats.auto} auto / ${stats.selfCheck} self-check`
}

function exerciseTypeLabel(type: string): string {
  switch (type) {
    case 'fill-blank':
      return 'Fill the blank'
    case 'multiple-choice':
      return 'Multiple choice'
    case 'rewrite':
      return 'Rewrite'
    case 'translate':
      return 'Translate'
    case 'free-answer':
      return 'Short response'
    default:
      return type
  }
}

function evaluationLabel(mode: PracticeEvaluationMode): string {
  return mode === 'self-check' ? 'Self-check' : 'Auto-check'
}

function firstSentence(text: string | undefined): string | null {
  if (!text) return null
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return null
  const match = normalized.match(/^.+?[.!?](?=\s|$)/)
  return match ? match[0] : normalized
}

function taskLabelForMode(mode: PracticeMode | null): string {
  switch (mode) {
    case 'fill_blank':
      return 'Task'
    case 'choice':
      return 'Question'
    case 'rewrite':
      return 'Rewrite goal'
    case 'translate':
      return 'Translation task'
    case 'express':
      return 'Response prompt'
    default:
      return 'Task'
  }
}

function scoreToCefr(score: number): string {
  if (score <= 20) return 'A2'
  if (score <= 40) return 'B1'
  if (score <= 60) return 'B2'
  if (score <= 80) return 'C1'
  return 'C2'
}

function barColor(score: number, theme: ReturnType<typeof useTheme>): string {
  if (score >= 60) return theme.colors.status.success
  if (score >= 30) return theme.colors.status.warning
  return theme.colors.status.error
}

function findWeakestSkill(skillScores: Record<SkillTrack, number>): { skill: SkillTrack; score: number } {
  const keys: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
  let weakest = keys[0]
  let minScore = skillScores[keys[0]] ?? 0
  for (const key of keys) {
    const score = skillScores[key] ?? 0
    if (score < minScore) {
      minScore = score
      weakest = key
    }
  }
  return { skill: weakest, score: minScore }
}

function normalizeModes(exercise: LessonExercise): PracticeMode[] {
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

function modeEvaluation(exercise: LessonExercise): PracticeEvaluationMode {
  if (exercise.evaluationMode) {
    return exercise.evaluationMode
  }

  if (exercise.type === 'free-answer' || exercise.answer === 'Open response') {
    return 'self-check'
  }

  return 'auto'
}

function modeCountsForTrack(exercises: LessonExercise[]): Record<PracticeMode, { total: number; auto: number; selfCheck: number }> {
  const counts: Record<PracticeMode, { total: number; auto: number; selfCheck: number }> = {
    fill_blank: { total: 0, auto: 0, selfCheck: 0 },
    choice: { total: 0, auto: 0, selfCheck: 0 },
    rewrite: { total: 0, auto: 0, selfCheck: 0 },
    translate: { total: 0, auto: 0, selfCheck: 0 },
    express: { total: 0, auto: 0, selfCheck: 0 },
  }

  for (const exercise of exercises) {
    const evaluation = modeEvaluation(exercise)
    for (const mode of normalizeModes(exercise)) {
      counts[mode].total += 1
      if (evaluation === 'self-check') {
        counts[mode].selfCheck += 1
      } else {
        counts[mode].auto += 1
      }
    }
  }

  return counts
}

function recommendedModeForCounts(
  counts: Record<PracticeMode, { total: number; auto: number; selfCheck: number }>,
): PracticeMode | null {
  for (const mode of ['fill_blank', 'choice', 'rewrite', 'translate', 'express'] as const) {
    if (counts[mode].total > 0) {
      return mode
    }
  }
  return null
}

function SkillRow({
  name,
  level,
  score,
  theme,
  isRecommended,
  index,
}: {
  name: string
  level: string
  score: number
  theme: ReturnType<typeof useTheme>
  isRecommended: boolean
  index: number
}) {
  const barWidth = 18
  const filled = Math.round((score / 100) * barWidth)
  const empty = barWidth - filled
  const color = barColor(score, theme)
  const bar = '\u2588'.repeat(Math.max(0, filled)) + '\u2591'.repeat(Math.max(0, empty))
  const indicator = isRecommended ? ' <-- recommended' : ''
  return (
    <Text>
      <Text color={theme.colors.text.secondary}>[{index + 1}] </Text>
      <Text bold={isRecommended}>{name.padEnd(11)}</Text>
      <Text>{level.padEnd(4)}</Text>
      <Text color={color}>{String(score).padStart(3)} </Text>
      <Text color={color}>{bar}</Text>
      <Text color={theme.colors.status.success}>{indicator}</Text>
    </Text>
  )
}

function NoProfileState() {
  return (
    <EmptyState
      title="Create a profile to practice"
      description="Profiles track your learning and skill progress."
      hint="Press Enter to run eng start and create your profile."
    />
  )
}

function NoProgressState() {
  return (
    <EmptyState
      title="Start learning to see practice routes"
      description="Complete a lesson or generate a plan to get practice recommendations."
      hint="Open the command line and type: eng start"
    />
  )
}

function SessionFeedback({
  result,
  theme,
}: {
  result: ResultBlock | null
  theme: ReturnType<typeof useTheme>
}) {
  if (!result) return null

  const positiveLabel = result.evaluationMode === 'self-check' ? 'Completed.' : 'Correct!'
  const negativeLabel = result.evaluationMode === 'self-check' ? 'Skipped for review.' : 'Not quite.'

  return (
    <Box flexDirection="column" marginTop={1} marginBottom={1}>
      <Text color={result.correct ? theme.colors.status.success : theme.colors.status.warning}>
        {result.correct ? `\u2713 ${positiveLabel}` : `\u21ba ${negativeLabel}`}
      </Text>
      {result.expected ? (
        <Text color={theme.colors.text.secondary}>Expected: {result.expected}</Text>
      ) : null}
      {result.sampleAnswer ? (
        <Text color={theme.colors.text.secondary}>Sample answer: {result.sampleAnswer}</Text>
      ) : null}
      {result.explanation ? (
        <Text color={theme.colors.text.secondary} italic>{result.explanation}</Text>
      ) : null}
      {typeof result.delta === 'number' ? (
        <Text color={result.delta >= 0 ? theme.colors.status.success : theme.colors.status.error}>
          Score {result.delta > 0 ? '+' : ''}{result.delta}
        </Text>
      ) : null}
    </Box>
  )
}

function helperTextForExercise(exercise: ExerciseBlock | null, inputMode: InputMode): string | null {
  if (!exercise) return null

  if (exercise.type === 'multiple-choice' && inputMode === 'multiple-choice') {
    const labels = exercise.options.map((_, index) => String.fromCharCode(97 + index))
    const formatted = labels.length > 1
      ? `${labels.slice(0, -1).join(', ')}, or ${labels.at(-1)}`
      : labels[0] ?? 'a'
    return `Choose one option with ${formatted}.`
  }

  if (exercise.type === 'multiple-choice' && inputMode === 'text') {
    return 'Type the best option exactly as it appears in the prompt.'
  }

  if (exercise.type === 'fill-blank' && inputMode === 'text') {
    return 'Type a short answer that completes the sentence naturally.'
  }

  if (exercise.type === 'rewrite' && inputMode === 'text') {
    return 'Write one clearer, more natural version.'
  }

  if (exercise.type === 'translate' && inputMode === 'text') {
    return 'Type a natural translation in English.'
  }

  if (inputMode === 'self-check') {
    return 'Draft a short response mentally or on paper, then compare it with the guidance below.'
  }

  return null
}

function selfCheckGuidanceForExercise(
  exercise: ExerciseBlock | null,
  lesson: Lesson | undefined,
): string[] {
  if (!exercise || exercise.inputMode !== 'self-check') {
    return []
  }

  const lines: string[] = [
    'Respond first in your head or on paper, then compare before you mark it done.',
  ]

  const checkLine = firstSentence(exercise.selfCheckPrompt)
  if (checkLine) {
    lines.push(`Check for: ${checkLine}`)
  }

  const sampleLine = firstSentence(exercise.sampleAnswer)
  if (sampleLine) {
    lines.push(`Sample: ${sampleLine}`)
  } else {
    const example = firstSentence(lesson?.examples?.[0]?.english)
    if (example) {
      lines.push(`Model: ${example}`)
    }
  }

  if (exercise.practiceMode === 'express') {
    lines.push('Keep it short. One useful phrase or one concise answer is enough.')
  }

  if (exercise.practiceMode === 'rewrite') {
    lines.push('Aim for a cleaner, more natural version, not a completely new idea.')
  }

  return lines
}

// ── Step Panel Components ──────────────────────────────────────────

interface TrackSelectPanelProps {
  ctx: StepContext
  theme: ReturnType<typeof useTheme>
  scores: Record<SkillTrack, number> | undefined
  weakest: { skill: SkillTrack; score: number } | null
}

function TrackSelectPanel({ ctx, theme, scores, weakest }: TrackSelectPanelProps) {
  const items: ListSelectItem<SkillTrack>[] = SKILL_TRACKS.map((t) => ({
    value: t.key,
    label: `${t.name.padEnd(11)} ${scoreToCefr(scores?.[t.key] ?? 0).padEnd(4)} ${scores?.[t.key] ?? 0}`,
  }))

  const stepActions = useMemo<Action[]>(() => [
    {
      id: 'practice-track-back',
      label: 'Back to home',
      keys: ['escape'],
      handler: () => ctx.goBack(),
      scope: 'navigation',
      category: 'practice',
    },
  ], [ctx])
  useRegisterActions(stepActions)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between" marginBottom={1}>
        <Text bold>Practice</Text>
        <Text color={theme.colors.text.secondary}>
          {SKILL_TRACKS.length} routes {'\u00B7 '} Recommended: {weakest?.skill ?? 'grammar'}
        </Text>
      </Box>
      <Panel title="All Practice Routes">
        <ListSelect
          items={items}
          onSelect={(value) => {
            ctx.setData('track', value)
            ctx.goNext()
          }}
        />
      </Panel>
      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [↑↓] Navigate  [Enter] Select  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}

interface ModeSelectPanelProps {
  ctx: StepContext
  theme: ReturnType<typeof useTheme>
  modeCounts: Map<SkillTrack, Record<PracticeMode, { total: number; auto: number; selfCheck: number }>>
}

function ModeSelectPanel({ ctx, theme, modeCounts }: ModeSelectPanelProps) {
  const track = ctx.data.track as SkillTrack | undefined
  const counts = track ? modeCounts.get(track) : undefined

  const availableModes = useMemo(() => {
    if (!track) return []
    const cnt = modeCounts.get(track) ?? modeCountsForTrack([])
    return PRACTICE_MODES.filter((mode) => cnt[mode.key].total > 0)
  }, [modeCounts, track])

  const recommendedMode = track
    ? recommendedModeForCounts(modeCounts.get(track) ?? modeCountsForTrack([]))
    : null

  const unavailableModes = useMemo(() => {
    if (!track) return []
    const available = new Set(availableModes.map((mode) => mode.key))
    return PRACTICE_MODES.filter((mode) => !available.has(mode.key))
  }, [availableModes, track])

  const modeOptions: RadioListOption[] = availableModes.map((mode) => {
    const stats = counts?.[mode.key] ?? { total: 0, auto: 0, selfCheck: 0 }
    const isRec = recommendedMode === mode.key
    return {
      value: mode.key,
      label: `${mode.title} \u00B7 ${stats.total} drills \u00B7 ${modeEvaluationLabel(stats)}${isRec ? ' \u00B7 recommended' : ''}`,
    }
  })

  const selected = (ctx.data.mode as PracticeMode | null) ?? recommendedMode
  const stepActions = useMemo<Action[]>(() => [
    {
      id: 'practice-mode-back',
      label: 'Back to track selection',
      keys: ['escape'],
      handler: () => ctx.goBack(),
      scope: 'navigation',
      category: 'practice',
    },
  ], [ctx])
  useRegisterActions(stepActions)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box marginBottom={1}>
        <Text bold>Practice: {SKILL_TRACKS.find((item) => item.key === track)?.name}</Text>
      </Box>
      <Panel title="Choose a mode">
        <Box flexDirection="column">
          {availableModes.length > 0 ? (
            <RadioList
              options={modeOptions}
              selected={selected}
              onSelect={(value) => {
                ctx.setData('mode', value as PracticeMode)
                ctx.goNext()
              }}
            />
          ) : (
            <Text color={theme.colors.text.secondary}>No quick practice modes available for this track yet.</Text>
          )}
          {unavailableModes.length > 0 ? (
            <Box marginTop={1}>
              <Text color={theme.colors.text.secondary}>
                Not available in this track: {unavailableModes.map((mode) => mode.title).join(', ')}
              </Text>
            </Box>
          ) : null}
        </Box>
      </Panel>
      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [↑↓] Navigate  [Enter] Select  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}

interface CountSelectPanelProps {
  ctx: StepContext
  theme: ReturnType<typeof useTheme>
}

function CountSelectPanel({ ctx, theme }: CountSelectPanelProps) {
  const track = ctx.data.track as SkillTrack | undefined
  const mode = ctx.data.mode as PracticeMode | undefined

  const stepActions = useMemo<Action[]>(() => [
    {
      id: 'practice-count-back',
      label: 'Back to mode selection',
      keys: ['escape'],
      handler: () => ctx.goBack(),
      scope: 'navigation',
      category: 'practice',
    },
  ], [ctx])
  useRegisterActions(stepActions)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box marginBottom={1}>
        <Text bold>
          Practice: {SKILL_TRACKS.find((item) => item.key === track)?.name}
          {' \u00B7 '}
          {modeTitle(mode ?? null)}
        </Text>
      </Box>
      <Panel title="Exercises per session">
        <Box flexDirection="column">
          <Box marginBottom={1}>
            {COUNT_OPTIONS.map((count) => (
              <Text key={count} color={theme.colors.text.secondary}>
                {' '}{count}{' '}
              </Text>
            ))}
          </Box>
          <NumberInput
            defaultValue={COUNT_OPTIONS[0]}
            min={1}
            max={999}
            step={5}
            onSubmit={(value) => {
              ctx.setData('count', value)
              ctx.goNext()
            }}
            label="Count"
          />
        </Box>
      </Panel>
      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [←→] Adjust  Type a number  [Enter] Start  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}

// ── Session Step Component ──────────────────────────────────────────

interface SessionStepProps {
  ctx: StepContext
  dataDir: string
  lessonsById: Map<string, Lesson>
  theme: ReturnType<typeof useTheme>
  track: SkillTrack
  mode: PracticeMode
  count: number
}

function SessionStepComponent({ ctx, dataDir, lessonsById, theme, track, mode, count }: SessionStepProps) {
  const [sessionDisplay, setSessionDisplay] = useState<SessionDisplay>({
    status: 'starting',
    exercise: null,
    result: null,
    summary: null,
    current: 0,
    total: count,
    inputMode: 'text',
  })
  const [answerText, setAnswerText] = useState('')
  const [accResults, setAccResults] = useState<ResultBlock[]>([])
  const processRef = useRef<RunningProcess | null>(null)
  const bufferRef = useRef('')
  const accResultsRef = useRef<ResultBlock[]>([])
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx

  const { suspend, restore } = useShellSuspension()

  const processChunk = useCallback((chunk: string) => {
    bufferRef.current += chunk
    const { events, rest } = consumeProtocolBuffer(bufferRef.current)
    bufferRef.current = rest

    for (const event of events) {
      switch (event.type) {
        case 'HEADER':
          setSessionDisplay((prev) => ({
            ...prev,
            status: 'starting',
            total: event.payload.count,
          }))
          break
        case 'EXERCISE':
          setSessionDisplay({
            status: 'exercise',
            exercise: event.payload,
            result: null,
            summary: null,
            current: event.payload.number - 1,
            total: event.payload.total,
            inputMode: event.payload.inputMode,
          })
          break
        case 'RESULT':
          accResultsRef.current = [...accResultsRef.current, event.payload]
          setAccResults(accResultsRef.current)
          setSessionDisplay((prev) => ({
            ...prev,
            status: 'feedback',
            result: event.payload,
          }))
          break
        case 'SUMMARY': {
          const finalResults = accResultsRef.current
          setAccResults(finalResults)
          setSessionDisplay((prev) => ({
            ...prev,
            status: 'complete',
            summary: event.payload,
          }))
          ctxRef.current.setData('accResults', finalResults)
          ctxRef.current.setData('summary', event.payload)
          ctxRef.current.goNext()
          break
        }
      }
    }
  }, [])

  useEffect(() => {
    const runner = createCliProcessRunner(dataDir)
    const proc = runner.spawn(`practice ${track} --mode ${mode} --count ${count} --protocol tui`)
    processRef.current = proc
    bufferRef.current = ''
    setAnswerText('')
    accResultsRef.current = []
    setAccResults([])
    setSessionDisplay({
      status: 'starting',
      exercise: null,
      result: null,
      summary: null,
      current: 0,
      total: count,
      inputMode: 'text',
    })

    suspend()

    const unsubStdout = proc.onStdout(processChunk)
    const unsubStderr = proc.onStderr(processChunk)
    const unsubExit = proc.onExit(() => {
      processRef.current = null
      setSessionDisplay((prev) => (
        prev.summary
          ? prev
          : { ...prev, status: 'error', error: 'Practice session ended unexpectedly.' }
      ))
    })

    return () => {
      unsubStdout()
      unsubStderr()
      unsubExit()
      if (processRef.current) {
        try { processRef.current.kill() } catch { /* noop */ }
        processRef.current = null
      }
      restore()
    }
  }, [dataDir, track, mode, count, processChunk, suspend, restore])

  // Combined session input handler: multi-choice, self-check, text input, abort
  useInputInScope((input: string, key: Key) => {
    // Esc aborts session
    if (input === '\u001b') {
      ctxRef.current.goTo('track-select')
      return true
    }

    if (!processRef.current) return true

    const mode = sessionDisplay.inputMode

    // Multiple choice: a-d
    if (mode === 'multiple-choice' && /^[a-d]$/i.test(input)) {
      processRef.current.sendStdin(`${input.toLowerCase()}\n`)
      setSessionDisplay((prev) => ({ ...prev, status: 'feedback', result: null }))
      return true
    }

    // Self-check: D(one) or S(skip)
    if (mode === 'self-check' && /^[dsDS]$/.test(input)) {
      processRef.current.sendStdin(`${input.toLowerCase()}\n`)
      setSessionDisplay((prev) => ({ ...prev, status: 'feedback', result: null }))
      return true
    }

    // Text mode input buffer
    if (mode === 'text') {
      if (input === '\r') {
        processRef.current.sendStdin(`${answerText}\n`)
        setAnswerText('')
        setSessionDisplay((prev) => ({ ...prev, status: 'feedback', result: null }))
        return true
      }
      if (key.backspace || input === '\b' || input === '\x7f') {
        setAnswerText((prev) => prev.slice(0, -1))
        return true
      }
      if (input.length === 1 && input >= ' ' && input <= '~') {
        setAnswerText((prev) => prev + input)
        return true
      }
    }

    // Consume all input during session to prevent navigation interference
    return true
  }, 'process', [sessionDisplay.inputMode, answerText])

  if (sessionDisplay.status === 'starting') {
    return (
      <Box flexDirection="column" paddingX={1} paddingY={1}>
        <Text color={theme.colors.text.secondary}>Starting practice session...</Text>
      </Box>
    )
  }

  if (sessionDisplay.status === 'error') {
    return (
      <Box flexDirection="column" paddingX={1} paddingY={1}>
        <Text color={theme.colors.status.error}>{sessionDisplay.error ?? 'Session error'}</Text>
        <Text color={theme.colors.text.secondary}>Press Esc to return to track selection.</Text>
      </Box>
    )
  }

  const exercise = sessionDisplay.exercise
  const lesson = exercise ? lessonsById.get(exercise.lessonId) : undefined
  const inputMode = exercise?.inputMode ?? sessionDisplay.inputMode
  const helperText = helperTextForExercise(exercise, inputMode)
  const selfCheckGuidance = selfCheckGuidanceForExercise(exercise, lesson)
  const lessonFocus = firstSentence(lesson?.explanation?.english)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between" marginBottom={1}>
        <Text bold>
          Practice: {SKILL_TRACKS.find((item) => item.key === track)?.name}
          {' \u00B7 '}
          {modeTitle(mode)}
        </Text>
        <Text color={theme.colors.text.secondary}>
          Exercise {exercise?.number ?? sessionDisplay.current + 1}/{sessionDisplay.total}
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text color={theme.colors.text.secondary}>{modeDescription(mode)}</Text>
      </Box>

      {exercise ? (
        <Box flexDirection="column">
          <Panel title={exercise.lessonTitle || `Exercise ${exercise.number}`}>
            <Box flexDirection="column">
              <Text color={theme.colors.text.secondary}>
                Topic: {exercise.lessonTitle} \u00B7 Format: {exerciseTypeLabel(exercise.type)} \u00B7 Check: {evaluationLabel(exercise.evaluationMode)}
              </Text>
              {lessonFocus ? (
                <Box marginTop={1}>
                  <Text color={theme.colors.text.secondary}>Focus: {lessonFocus}</Text>
                </Box>
              ) : null}
              <Box marginTop={1}>
                <Text bold>{taskLabelForMode(exercise.practiceMode)}</Text>
              </Box>
              <Box>
                <Text>{exercise.prompt}</Text>
              </Box>
              {helperText ? (
                <Box marginTop={1}>
                  <Text color={theme.colors.text.secondary}>{helperText}</Text>
                </Box>
              ) : null}
              {inputMode === 'multiple-choice' && exercise.options.length > 0 ? (
                <Box flexDirection="column" marginTop={1}>
                  {exercise.options.map((option, index) => (
                    <Text key={option}>
                      <Text color={theme.colors.focus.active}>{String.fromCharCode(97 + index)}) </Text>
                      {option}
                    </Text>
                  ))}
                </Box>
              ) : null}
              {inputMode === 'self-check' ? (
                <Box flexDirection="column" marginTop={1}>
                  {selfCheckGuidance.map((line) => (
                    <Text key={line} color={theme.colors.text.secondary}>
                      {line}
                    </Text>
                  ))}
                </Box>
              ) : null}
            </Box>
          </Panel>

          <SessionFeedback result={sessionDisplay.result} theme={theme} />

          {inputMode === 'text' ? (
            <Box marginTop={1}>
              <Text>
                <Text color={theme.colors.focus.active}>{'> '}</Text>
                <Text>{answerText}</Text>
                <Text color={theme.colors.text.secondary}>_</Text>
              </Text>
            </Box>
          ) : inputMode === 'multiple-choice' ? (
            <Box marginTop={1}>
              <Text color={theme.colors.text.secondary}>Press a-d to answer</Text>
            </Box>
          ) : (
            <Box marginTop={1}>
              <Text color={theme.colors.text.secondary}>[D] Done after checking your response  [S] Skip</Text>
            </Box>
          )}
        </Box>
      ) : (
        <Text color={theme.colors.text.secondary}>Waiting for exercise...</Text>
      )}

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          {inputMode === 'text'
            ? 'Type answer + Enter  [Esc] Abort'
            : inputMode === 'multiple-choice'
              ? '[a-d] Select  [Esc] Abort'
              : '[D] Done  [S] Skip  [Esc] Abort'}
        </Text>
      </Box>
    </Box>
  )
}

// ── Results Step Component ──────────────────────────────────────────

interface ResultsStepProps {
  ctx: StepContext
  theme: ReturnType<typeof useTheme>
  track: SkillTrack
  mode: PracticeMode
}

function ResultsStepComponent({ ctx, theme, track, mode }: ResultsStepProps) {
  const accResults = (ctx.data.accResults as ResultBlock[] | undefined) ?? []
  const summary = ctx.data.summary as SummaryBlock | undefined

  const resultsActions = useMemo<Action[]>(() => [
    {
      id: 'practice-results-again',
      label: 'Practice again',
      keys: ['p'],
      handler: () => ctx.goTo('track-select'),
      scope: 'navigation',
      category: 'practice',
    },
    {
      id: 'practice-results-lobby',
      label: 'Return to lobby',
      keys: ['l', 'escape'],
      handler: () => ctx.goTo('track-select'),
      scope: 'navigation',
      category: 'practice',
    },
  ], [ctx])
  useRegisterActions(resultsActions)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box marginBottom={1}>
        <Text bold>Session Complete!</Text>
        <Text color={theme.colors.text.secondary}>
          {'  '}
          {SKILL_TRACKS.find((item) => item.key === track)?.name}
          {' \u00B7 '}
          {PRACTICE_MODES.find((m) => m.key === mode)?.title}
        </Text>
      </Box>

      {summary ? (
        <Panel title="Results">
          <Box flexDirection="column">
            <Text>Correct: <Text bold>{summary.correct}/{summary.total}</Text> ({summary.percent}%)</Text>
            <Text>Time: {summary.timeMinutes > 0 ? `${summary.timeMinutes}m ` : ''}{summary.timeSeconds}s</Text>
            {typeof summary.score === 'number' ? (
              <Text>Track score: <Text color={theme.colors.status.success}>{summary.score}</Text></Text>
            ) : null}
            {typeof summary.mistakes === 'number' ? (
              <Text>Mistakes tracked: {summary.mistakes}</Text>
            ) : null}
          </Box>
        </Panel>
      ) : null}

      <Box flexDirection="column" marginTop={1}>
        <Panel title="Session Review">
          <Box flexDirection="column">
            {accResults.filter((item) => !item.correct).length === 0 ? (
              <Text color={theme.colors.status.success}>No mistakes in this run. Great job.</Text>
            ) : (
              accResults.filter((item) => !item.correct).map((item, index) => (
                <Box key={`${item.expected ?? item.sampleAnswer ?? 'review'}-${index}`} flexDirection="column" marginBottom={1}>
                  <Text color={theme.colors.status.warning}>
                    {item.evaluationMode === 'self-check' ? 'Review' : 'Incorrect'}
                  </Text>
                  {item.expected ? <Text color={theme.colors.text.secondary}>Expected: {item.expected}</Text> : null}
                  {item.sampleAnswer ? <Text color={theme.colors.text.secondary}>Sample answer: {item.sampleAnswer}</Text> : null}
                  {item.explanation ? <Text color={theme.colors.text.secondary} italic>{item.explanation}</Text> : null}
                </Box>
              ))
            )}
          </Box>
        </Panel>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>[P] Practice again  [L] Return to lobby</Text>
      </Box>
    </Box>
  )
}

// ── Main PracticeScreen ─────────────────────────────────────────────

export function PracticeScreen() {
  const { profile, progress, dataDir, lessons } = useAppData()
  const theme = useTheme()
  const [resetKey, setResetKey] = useState(0)

  const scores = progress?.skillScores
  const weakest = useMemo(() => (scores ? findWeakestSkill(scores) : null), [scores])

  const exercisesByTrack = useMemo(() => {
    const out = new Map<SkillTrack, LessonExercise[]>()
    for (const track of SKILL_TRACKS.map((item) => item.key)) {
      out.set(track, [])
    }

    for (const lesson of lessons ?? []) {
      if (!lesson.exercises || !Array.isArray(lesson.exercises)) continue
      const bucket = out.get(lesson.track as SkillTrack)
      if (bucket) {
        bucket.push(...lesson.exercises)
      }
    }

    return out
  }, [lessons])

  const lessonsById = useMemo(() => {
    const out = new Map<string, Lesson>()
    for (const lesson of lessons ?? []) {
      out.set(lesson.id, lesson)
    }
    return out
  }, [lessons])

  const modeCounts = useMemo(() => {
    const out = new Map<SkillTrack, Record<PracticeMode, { total: number; auto: number; selfCheck: number }>>()
    for (const track of SKILL_TRACKS.map((item) => item.key)) {
      out.set(track, modeCountsForTrack(exercisesByTrack.get(track) ?? []))
    }
    return out
  }, [exercisesByTrack])

  if (!profile) {
    return <Box flexDirection="column" paddingX={1}><NoProfileState /></Box>
  }

  if (!progress) {
    return <Box flexDirection="column" paddingX={1}><NoProgressState /></Box>
  }

  const hasAnyScore = Object.values(progress.skillScores).some((score) => score > 0)
  if (!hasAnyScore || !weakest) {
    return <Box flexDirection="column" paddingX={1}><NoProgressState /></Box>
  }

  const steps = useMemo<Step[]>(() => [
    {
      id: 'track-select',
      title: 'Track',
      component: (ctx) => (
        <TrackSelectPanel
          ctx={ctx}
          theme={theme}
          scores={scores}
          weakest={weakest}
        />
      ),
    },
    {
      id: 'mode-select',
      title: 'Mode',
      component: (ctx) => (
        <ModeSelectPanel
          ctx={ctx}
          theme={theme}
          modeCounts={modeCounts}
        />
      ),
    },
    {
      id: 'count-select',
      title: 'Count',
      component: (ctx) => (
        <CountSelectPanel
          ctx={ctx}
          theme={theme}
        />
      ),
    },
    {
      id: 'session',
      title: 'Session',
      component: (ctx: StepContext) => (
        <SessionStepComponent
          ctx={ctx}
          dataDir={dataDir}
          lessonsById={lessonsById}
          theme={theme}
          track={ctx.data.track as SkillTrack}
          mode={ctx.data.mode as PracticeMode}
          count={(ctx.data.count as number) ?? COUNT_OPTIONS[0]}
        />
      ),
    },
    {
      id: 'results',
      title: 'Results',
      component: (ctx: StepContext) => {
        const track = (ctx.data.track as SkillTrack | undefined) ?? weakest.skill
        const mode = (ctx.data.mode as PracticeMode | undefined) ?? 'fill_blank'
        return (
          <ResultsStepComponent
            ctx={ctx}
            theme={theme}
            track={track}
            mode={mode}
          />
        )
      },
    },
  ], [theme, scores, weakest, modeCounts, lessonsById, dataDir])

  return (
    <Box flexDirection="column" paddingX={1}>
      <StepFlow
        key={resetKey}
        steps={steps}
        initialData={{}}
        onCancel={() => setResetKey((k) => k + 1)}
      />
    </Box>
  )
}
