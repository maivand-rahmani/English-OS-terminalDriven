import React from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'

interface SpeakingCorrection {
  original: string
  corrected: string
  explanation: string
}

interface SpeakingFeedback {
  fluency: number
  grammar: number
  vocabulary: number
  clarity: number
  strongPoint: string
  corrections: SpeakingCorrection[]
  nextDrill: string
}

interface AIFeedbackEntryGuard {
  type?: string
  date?: string
  sessionId?: string
  feedback?: unknown
  prompt?: string
  text?: string
}

function asFeedbackEntry(value: unknown): AIFeedbackEntryGuard | null {
  if (!value || typeof value !== 'object') return null
  return value as AIFeedbackEntryGuard
}

function asSpeakingFeedback(value: unknown): SpeakingFeedback | null {
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  const hasScores =
    typeof obj.fluency === 'number'
    && typeof obj.grammar === 'number'
    && typeof obj.vocabulary === 'number'
    && typeof obj.clarity === 'number'
  if (!hasScores) return null
  return {
    fluency: obj.fluency as number,
    grammar: obj.grammar as number,
    vocabulary: obj.vocabulary as number,
    clarity: obj.clarity as number,
    strongPoint: typeof obj.strongPoint === 'string' ? obj.strongPoint : 'No strong point available',
    corrections: Array.isArray(obj.corrections)
      ? obj.corrections
        .filter((c): c is SpeakingCorrection => {
          if (!c || typeof c !== 'object') return false
          const co = c as Record<string, unknown>
          return typeof co.original === 'string'
            && typeof co.corrected === 'string'
            && typeof co.explanation === 'string'
        })
      : [],
    nextDrill: typeof obj.nextDrill === 'string' ? obj.nextDrill : 'Keep practicing with a new speaking prompt.',
  }
}

function getLevelFromProfile(level: string | undefined): string {
  return level ?? 'A2'
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function SpeakScreen() {
  const { profile, sessions, aiFeedback, lessons } = useAppData()
  const theme = useTheme()

  if (!profile) {
    return (
      <EmptyState
        title="No Profile"
        description="Create a profile to start speaking practice"
        hint="Use the Dashboard to set up your learner profile."
      />
    )
  }

  const speakingSessions = [...sessions]
    .filter((s) => s.tracks.includes('speaking'))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const latest = speakingSessions[0]

  const typedFeedback = aiFeedback.map(asFeedbackEntry).filter((e): e is AIFeedbackEntryGuard => e !== null)
  const matchBySession = latest
    ? typedFeedback.find((entry) => entry.type === 'speaking' && entry.sessionId === latest.id)
    : undefined
  const latestSpeakingEntry =
    matchBySession
    ?? [...typedFeedback]
      .filter((entry) => entry.type === 'speaking')
      .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime())[0]

  const parsedFeedback = asSpeakingFeedback(latestSpeakingEntry?.feedback)
  const lessonId = latest?.lessonIds[0]
  const lesson = lessonId ? lessons.find((l) => l.id === lessonId) : undefined
  const prompt = lesson?.productionTask?.mode === 'speaking'
    ? lesson.productionTask.prompt
    : lesson?.title
      ? `Speak about: ${lesson.title}`
      : 'Run eng speak to generate your next speaking prompt.'

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>Speaking Practice</Text>
          <Text color={theme.colors.text.secondary}>
            Level <Badge variant="info">{getLevelFromProfile(profile.currentLevel)}</Badge>
          </Text>
        </Box>
      </Box>

      <Panel title="Prompt">
        <Text>{prompt}</Text>
      </Panel>

      <Panel title="Latest Response">
        {!latest ? (
          <Text color={theme.colors.text.secondary}>No speaking sessions yet. Start one with eng speak.</Text>
        ) : (
          <Box flexDirection="column">
            <Text color={theme.colors.text.secondary}>
              {formatDate(latest.date)} · {latest.speakingMinutes}m · {latest.outputDone ? 'output done' : 'output pending'}
            </Text>
            <Text>{latest.notes && latest.notes.length > 0 ? latest.notes : 'No transcript preview saved for this session.'}</Text>
          </Box>
        )}
      </Panel>

      <Panel title="AI Feedback">
        {!parsedFeedback ? (
          <Text color={theme.colors.text.secondary}>
            No AI speaking feedback yet. Complete a speaking session with AI enabled to see corrections.
          </Text>
        ) : (
          <Box flexDirection="column">
            <Text>
              Fluency <Badge variant="info">{parsedFeedback.fluency}</Badge>{' '}
              Grammar <Badge variant="info">{parsedFeedback.grammar}</Badge>{' '}
              Vocabulary <Badge variant="info">{parsedFeedback.vocabulary}</Badge>{' '}
              Clarity <Badge variant="info">{parsedFeedback.clarity}</Badge>
            </Text>
            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.status.success}>Strong point</Text>
              <Text color={theme.colors.text.secondary}>{parsedFeedback.strongPoint}</Text>
            </Box>
            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.focus.active}>Corrections</Text>
              {parsedFeedback.corrections.length === 0 ? (
                <Text color={theme.colors.text.secondary}>No corrections recorded.</Text>
              ) : (
                parsedFeedback.corrections.map((c, i) => (
                  <Text key={i} color={theme.colors.text.secondary}>
                    {i + 1}. '{c.original}' {'->'} '{c.corrected}' ({c.explanation})
                  </Text>
                ))
              )}
            </Box>
            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.status.warning}>Next drill</Text>
              <Text color={theme.colors.text.secondary}>{parsedFeedback.nextDrill}</Text>
            </Box>
          </Box>
        )}
      </Panel>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [Ctrl+S] Start recording  [Enter] Submit  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
