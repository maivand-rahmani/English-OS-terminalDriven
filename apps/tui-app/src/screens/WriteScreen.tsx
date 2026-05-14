import React from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'

interface WritingFeedback {
  correctedVersion: string
  mainIssues: string[]
  vocabularyUpgrades: string[]
  cefrEstimate: string
  nextTask: string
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

function asWritingFeedback(value: unknown): WritingFeedback | null {
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  if (typeof obj.correctedVersion !== 'string') return null
  if (!Array.isArray(obj.mainIssues)) return null
  if (!Array.isArray(obj.vocabularyUpgrades)) return null
  return {
    correctedVersion: obj.correctedVersion,
    mainIssues: obj.mainIssues.filter((v): v is string => typeof v === 'string'),
    vocabularyUpgrades: obj.vocabularyUpgrades.filter((v): v is string => typeof v === 'string'),
    cefrEstimate: typeof obj.cefrEstimate === 'string' ? obj.cefrEstimate : 'N/A',
    nextTask: typeof obj.nextTask === 'string' ? obj.nextTask : 'Continue writing and submit another response.',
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

export function WriteScreen() {
  const { profile, sessions, aiFeedback } = useAppData()
  const theme = useTheme()

  if (!profile) {
    return (
      <EmptyState
        title="No Profile"
        description="Create a profile to start writing practice"
        hint="Use the Dashboard to set up your learner profile."
      />
    )
  }

  const writingSessions = [...sessions]
    .filter((s) => s.tracks.includes('writing'))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const latest = writingSessions[0]

  const typedFeedback = aiFeedback.map(asFeedbackEntry).filter((e): e is AIFeedbackEntryGuard => e !== null)
  const writingEntry = [...typedFeedback]
    .filter((entry) => entry.feedback && (entry.type === 'writing' || typeof entry.text === 'string'))
    .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime())[0]
  const parsedFeedback = asWritingFeedback(writingEntry?.feedback)

  const taskText = writingEntry?.prompt
    ?? 'Run eng write to generate a writing task based on your current level.'

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>Writing Practice</Text>
          <Text color={theme.colors.text.secondary}>
            Level <Badge variant="info">{getLevelFromProfile(profile.currentLevel)}</Badge>
          </Text>
        </Box>
      </Box>

      <Panel title="Task">
        <Text>{taskText}</Text>
      </Panel>

      <Panel title="Latest Response">
        {!latest ? (
          <Text color={theme.colors.text.secondary}>No writing sessions yet. Start one with eng write.</Text>
        ) : (
          <Box flexDirection="column">
            <Text color={theme.colors.text.secondary}>
              {formatDate(latest.date)} · {latest.writingWords} words · {latest.durationMinutes}m
            </Text>
            <Text>
              {writingEntry?.text && writingEntry.text.length > 0
                ? writingEntry.text
                : latest.notes ?? 'No response preview saved for this session.'}
            </Text>
          </Box>
        )}
      </Panel>

      <Panel title="AI Feedback">
        {!parsedFeedback ? (
          <Text color={theme.colors.text.secondary}>
            No AI writing feedback yet. Complete a writing session with AI enabled to see corrections.
          </Text>
        ) : (
          <Box flexDirection="column">
            <Text>
              CEFR estimate <Badge variant="info">{parsedFeedback.cefrEstimate}</Badge>
            </Text>

            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.status.error}>Main issues</Text>
              {parsedFeedback.mainIssues.length === 0 ? (
                <Text color={theme.colors.text.secondary}>No issues recorded.</Text>
              ) : (
                parsedFeedback.mainIssues.map((issue, i) => (
                  <Text key={i} color={theme.colors.text.secondary}>- {issue}</Text>
                ))
              )}
            </Box>

            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.status.info}>Vocabulary upgrades</Text>
              {parsedFeedback.vocabularyUpgrades.length === 0 ? (
                <Text color={theme.colors.text.secondary}>No vocabulary suggestions recorded.</Text>
              ) : (
                parsedFeedback.vocabularyUpgrades.map((item, i) => (
                  <Text key={i} color={theme.colors.text.secondary}>- {item}</Text>
                ))
              )}
            </Box>

            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.focus.active}>Corrected version</Text>
              <Text color={theme.colors.text.secondary}>{parsedFeedback.correctedVersion}</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.colors.status.warning}>Next task</Text>
              <Text color={theme.colors.text.secondary}>{parsedFeedback.nextTask}</Text>
            </Box>
          </Box>
        )}
      </Panel>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [Ctrl+W] Write  [Enter] Submit  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
