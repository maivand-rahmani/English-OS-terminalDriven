import React from 'react'
import { Box, Text, useWindowSize } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'
import type { SkillTrack } from '../types.js'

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

function SkillBar({
  name,
  level,
  score,
  theme,
}: {
  name: string
  level: string
  score: number
  theme: ReturnType<typeof useTheme>
}) {
  const barWidth = 18
  const filled = Math.round((score / 100) * barWidth)
  const empty = barWidth - filled
  const color = barColor(score, theme)
  const bar = '\u2588'.repeat(Math.max(0, filled)) + '\u2591'.repeat(Math.max(0, empty))
  return (
    <Text>
      <Text>{name.padEnd(11)}</Text>
      <Text>{level.padEnd(4)}</Text>
      <Text>{String(score).padStart(3)} </Text>
      <Text color={color}>{bar}</Text>
    </Text>
  )
}

const SKILL_TRACKS: Array<{ key: SkillTrack; name: string }> = [
  { key: 'grammar', name: 'Grammar' },
  { key: 'vocabulary', name: 'Vocabulary' },
  { key: 'listening', name: 'Listening' },
  { key: 'speaking', name: 'Speaking' },
  { key: 'writing', name: 'Writing' },
]

interface WeeklyDay {
  day: string
  minutes: number
}

function startOfWeekMonday(baseDate: Date): Date {
  const d = new Date(baseDate)
  const day = d.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + mondayOffset)
  d.setHours(0, 0, 0, 0)
  return d
}

function weeklyMinutesFromSessions(sessions: Array<{ date: string; durationMinutes: number }>): WeeklyDay[] {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const now = new Date()
  const start = startOfWeekMonday(now)
  const byDay = new Array(7).fill(0)

  for (const session of sessions) {
    const d = new Date(session.date)
    const idx = Math.floor((d.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
    if (idx >= 0 && idx < 7) {
      byDay[idx] += session.durationMinutes
    }
  }

  return labels.map((label, i) => ({ day: label, minutes: byDay[i] }))
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const year = d.getFullYear()
  return `${month}/${day}/${year}`
}

function NoDataState() {
  return (
    <Box flexDirection="column">
      <EmptyState
        title="No Statistics Yet"
        description="Complete some lessons and log sessions to see your statistics here."
        hint="Use eng start to begin your first session."
      />
    </Box>
  )
}

export function StatsScreen() {
  const { profile, progress, sessions, weeklyStats } = useAppData()
  const { columns } = useWindowSize()
  const isWide = (columns ?? 80) >= 90
  const theme = useTheme()

  if (!profile || !progress) {
    return <NoDataState />
  }

  const weekly = weeklyMinutesFromSessions(sessions)
  const totalMinutes = weekly.reduce((sum, d) => sum + d.minutes, 0)

  const recentSessions = [...sessions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>Statistics</Text>
          <Text color={theme.colors.text.secondary}>Weekly overview</Text>
        </Box>
        <Text color={theme.colors.text.secondary}>
          {profile.displayName} - {totalMinutes} min this week
        </Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Panel title="Weekly Summary">
          <Box columnGap={4}>
            <Box flexDirection="column">
              <Text bold color={theme.colors.focus.active}>{weeklyStats.streak}</Text>
              <Text color={theme.colors.text.secondary}>day streak</Text>
            </Box>
            <Box flexDirection="column">
              <Text bold color={theme.colors.focus.active}>{weeklyStats.weeklyMinutes}</Text>
              <Text color={theme.colors.text.secondary}>min this week</Text>
            </Box>
            <Box flexDirection="column">
              <Text bold color={theme.colors.focus.active}>{weeklyStats.outputDaysThisWeek}/7</Text>
              <Text color={theme.colors.text.secondary}>output days</Text>
            </Box>
          </Box>
        </Panel>
      </Box>

      <Box flexDirection={isWide ? 'row' : 'column'} gap={2} marginBottom={1}>
        <Panel title="Skill Scores">
          {SKILL_TRACKS.map((t) => (
            <SkillBar
              key={t.key}
              name={t.name}
              level={scoreToCefr(progress.skillScores[t.key] ?? 0)}
              score={progress.skillScores[t.key] ?? 0}
              theme={theme}
            />
          ))}
        </Panel>

        <Panel title="Weekly Activity">
          <Box flexDirection="column">
            {weekly.map((d) => {
              const barW = Math.max(1, Math.round(d.minutes / 2))
              const barFill =
                d.minutes > 0
                  ? '\u2588'.repeat(barW) + '\u2591'.repeat(Math.max(0, 30 - barW))
                  : '\u2591'.repeat(30)
              const barClr =
                d.minutes > 0 ? theme.colors.status.success : theme.colors.text.secondary
              return (
                <Text key={d.day}>
                  <Text>{d.day.padEnd(4)}</Text>
                  <Text color={barClr}>{barFill}</Text>
                  <Text> {d.minutes > 0 ? `${d.minutes}m` : '-'}</Text>
                </Text>
              )
            })}
            <Box marginTop={1}>
              <Text bold>
                Total: <Text color={theme.colors.focus.active}>{totalMinutes} min</Text>
              </Text>
            </Box>
          </Box>
        </Panel>
      </Box>

      <Box marginBottom={1}>
        <Panel title="Session History">
          {recentSessions.length === 0 ? (
            <Text color={theme.colors.text.secondary}>No sessions logged yet</Text>
          ) : (
            <Box flexDirection="column">
              {recentSessions.map((s, i) => (
                <Box key={s.id ?? i} columnGap={2}>
                  <Text color={theme.colors.text.secondary}>{formatDate(s.date)}</Text>
                  <Text>{s.durationMinutes} min</Text>
                  <Text color={theme.colors.text.secondary}>{s.tracks.join(', ')}</Text>
                  {s.outputDone ? <Badge variant="success">output</Badge> : null}
                </Box>
              ))}
            </Box>
          )}
        </Panel>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [T] Stats  [R] Review  [G] Log  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
