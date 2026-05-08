import { Box, Text } from 'ink'
import { format } from 'date-fns'
import type { Mistake, Progress, StudySession } from '../../core/schemas/progress.js'
import type { WeeklyReviewSummary } from '../../core/review/schema.js'
import { getDueItems } from '../../core/review/scheduler.js'
import { generateWeeklySummary } from '../../core/review/summary.js'
import { theme } from '../theme.js'

export interface ReviewScreenProps {
  progress: Progress | null
  mistakes: Mistake[]
  sessions: StudySession[]
  dataDir: string
  onStartReview: () => void
}

const TRACK_NAMES: Record<string, string> = {
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}

const TRACK_ORDER = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const

function severityColor(severity: string): string {
  if (severity === 'high') return theme.error
  if (severity === 'medium') return theme.warning
  return theme.secondary
}

function trackColor(count: number): string {
  if (count > 0) return theme.warning
  return theme.secondary
}

export function ReviewScreen({
  progress,
  mistakes,
  sessions,
  dataDir: _dataDir,
  onStartReview: _onStartReview,
}: ReviewScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')

  // No progress: empty state
  if (!progress) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text color={theme.secondary}>{todayStr}</Text>
        </Box>
        <Box
          flexDirection="column"
          marginTop={1}
          paddingX={1}
          borderStyle="round"
          borderColor={theme.secondary}
        >
          <Text>No progress data available yet.</Text>
          <Text>Start studying to build up your review queue.</Text>
        </Box>
        <Box marginTop={1}>
          <Text color={theme.secondary}>
            [Enter] Run review --interactive  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
          </Text>
        </Box>
      </Box>
    )
  }

  const due = getDueItems(mistakes)

  let summary: WeeklyReviewSummary | null = null
  try {
    summary = generateWeeklySummary({ sessions, mistakes, progress })
  } catch {
    // Continue without summary if generation fails
  }

  return (
    <Box flexDirection="column">
      {/* Header */}
      <Box paddingX={1}>
        <Box justifyContent="space-between" flexGrow={1}>
          <Text bold>English OS 2.0</Text>
          <Text color={theme.secondary}>{todayStr}</Text>
        </Box>
      </Box>

      {/* Due Mistakes Panel */}
      <Box
        flexDirection="column"
        marginTop={1}
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
      >
        <Text bold color={theme.focus}>
          Due Mistakes ({due.dueCount})
        </Text>

        {/* Track breakdown */}
        <Box marginTop={1} flexWrap="wrap">
          {TRACK_ORDER.map((track, i) => (
            <Text key={track}>
              {i > 0 && '  '}
              <Text dimColor>{TRACK_NAMES[track]}: </Text>
              <Text color={trackColor(due.byTrack[track] || 0)}>
                {due.byTrack[track] || 0}
              </Text>
            </Text>
          ))}
        </Box>

        {/* Mistake list or empty state */}
        <Box flexDirection="column" marginTop={1}>
          {due.dueCount > 0 ? (
            due.dueMistakes.map((m, i) => (
              <Box key={m.id} flexDirection="column" marginTop={i > 0 ? 1 : 0}>
                <Text>
                  <Text color={theme.error}>{m.original}</Text>
                  {'  '}
                  <Text color={theme.success}>{m.correction}</Text>
                </Text>
                <Text color={theme.secondary}>{m.explanation}</Text>
                <Text dimColor>
                  {TRACK_NAMES[m.track] || m.track} ·{' '}
                  <Text color={severityColor(m.severity)}>{m.severity}</Text>
                </Text>
              </Box>
            ))
          ) : (
            <Text color={theme.success}>No due mistakes! Great job!</Text>
          )}
        </Box>
      </Box>

      {/* Weekly Summary Panel */}
      {summary ? (
        <Box
          flexDirection="column"
          marginTop={1}
          paddingX={1}
          borderStyle="round"
          borderColor={theme.secondary}
        >
          <Text bold color={theme.focus}>
            Weekly Summary
          </Text>
          <Box flexDirection="column" marginTop={1}>
            <Text>
              <Text dimColor>Output days: </Text>
              <Text color={theme.info}>{summary.outputDays}</Text>
            </Text>
            <Text>
              <Text dimColor>Speaking minutes: </Text>
              <Text color={theme.info}>{summary.speakingMinutes}</Text>
            </Text>
            <Text>
              <Text dimColor>Writing words: </Text>
              <Text color={theme.info}>{summary.writingWords}</Text>
            </Text>
            {summary.weakSkills.length > 0 && (
              <Text>
                <Text dimColor>Weak skills: </Text>
                <Text color={theme.warning}>{summary.weakSkills.join(', ')}</Text>
              </Text>
            )}
          </Box>

          {summary.topPatterns.length > 0 && (
            <Box flexDirection="column" marginTop={1}>
              <Text bold>Top mistake patterns:</Text>
              {summary.topPatterns.map((p, i) => (
                <Text key={i}>
                  <Text color={theme.error}>- </Text>
                  <Text>{p.pattern}</Text>
                  <Text dimColor> ({p.count}x)</Text>
                </Text>
              ))}
            </Box>
          )}

          {summary.recommendations.length > 0 && (
            <Box flexDirection="column" marginTop={1}>
              <Text bold color={theme.focus}>
                Recommendations
              </Text>
              {summary.recommendations.map((r, i) => (
                <Text key={i}>
                  <Text color={theme.success}>{'> '}</Text>
                  <Text>{r}</Text>
                </Text>
              ))}
            </Box>
          )}
        </Box>
      ) : (
        <Box
          flexDirection="column"
          marginTop={1}
          paddingX={1}
          borderStyle="round"
          borderColor={theme.secondary}
        >
          <Text bold color={theme.focus}>
            Weekly Summary
          </Text>
          <Box marginTop={1}>
            <Text color={theme.secondary}>No session data available for this week yet.</Text>
          </Box>
        </Box>
      )}

      {/* Footer */}
      <Box marginTop={1} paddingX={1}>
        <Text color={theme.secondary}>
          [Enter] Run review --interactive  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
