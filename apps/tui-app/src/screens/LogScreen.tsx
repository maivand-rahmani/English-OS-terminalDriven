import React from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'
import type { StudySession, SkillTrack } from '../types.js'

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function trackBadgeVariant(_track: SkillTrack): 'neutral' {
  return 'neutral'
}

function SessionLine({
  session,
  theme,
}: {
  session: StudySession
  theme: ReturnType<typeof useTheme>
}) {
  const outputColor = session.outputDone
    ? theme.colors.status.success
    : theme.colors.status.error
  const outputLabel = session.outputDone ? 'done' : 'no output'

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box columnGap={2}>
        <Text>{formatDate(session.date)}</Text>
        <Text>{formatDuration(session.durationMinutes)}</Text>
        <Text color={outputColor}>{outputLabel}</Text>
      </Box>
      {session.tracks.length > 0 && (
        <Box columnGap={1}>
          <Text color={theme.colors.text.muted}>tracks:</Text>
          {session.tracks.map((t) => (
            <Badge key={t} variant={trackBadgeVariant(t)} compact>
              {t}
            </Badge>
          ))}
        </Box>
      )}
      {session.notes && (
        <Text color={theme.colors.text.muted}>
          {session.notes.length > 80
            ? session.notes.slice(0, 77) + '...'
            : session.notes}
        </Text>
      )}
    </Box>
  )
}

export function LogScreen() {
  const { profile, sessions } = useAppData()
  const theme = useTheme()

  if (!profile) {
    return (
      <Box flexDirection="column">
        <EmptyState
          title="Create a profile to view session history"
          description="Profiles track your learning data. Create one in the Dashboard."
        />
      </Box>
    )
  }

  const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0)
  const totalSessions = sessions.length
  const avgDuration =
    totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0

  const recentSessions = [...sessions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8)

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* Header */}
      <Box justifyContent="space-between" marginBottom={1}>
        <Text bold>Session Log</Text>
        <Text>
          Total:{' '}
          <Badge variant="info">{String(totalSessions)}</Badge>
        </Text>
      </Box>

      {/* Summary stats */}
      <Box columnGap={4} marginBottom={1}>
        <Text>
          Study time:{' '}
          <Text color={theme.colors.focus.active}>
            {formatDuration(totalMinutes)}
          </Text>
        </Text>
        <Text>
          Sessions:{' '}
          <Text color={theme.colors.focus.active}>{String(totalSessions)}</Text>
        </Text>
        <Text>
          Avg session:{' '}
          <Text color={theme.colors.focus.active}>
            {formatDuration(avgDuration)}
          </Text>
        </Text>
      </Box>

      {/* Recent sessions */}
      <Panel title="Recent Sessions">
        {recentSessions.length === 0 ? (
          <EmptyState
            title="No sessions logged yet"
            description="Start a lesson or log a session manually to see your history here."
          />
        ) : (
          <Box flexDirection="column">
            {recentSessions.map((s) => (
              <SessionLine key={s.id} session={s} theme={theme} />
            ))}
            {sessions.length > 8 && (
              <Text color={theme.colors.text.muted}>
                Showing 8 of {sessions.length} sessions
              </Text>
            )}
          </Box>
        )}
      </Panel>

      {/* Footer */}
      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [G] Log new session  [↑↓] Scroll  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
