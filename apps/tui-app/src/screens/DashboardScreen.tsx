import React from 'react'
import { Box, Text, useWindowSize } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'
import type { StudySession, SkillTrack } from '../types.js'

function scoreToCefr(score: number): string {
  if (score <= 20) return 'A2'
  if (score <= 40) return 'B1'
  if (score <= 60) return 'B2'
  if (score <= 80) return 'C1'
  return 'C2'
}

function overallLevel(skillScores: Record<string, number>): string {
  const tracks: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
  const sum = tracks.reduce((acc, t) => acc + (skillScores[t] ?? 0), 0)
  return scoreToCefr(sum / 5)
}

function findWeakestSkill(skillScores: Record<string, number>): { skill: string; score: number } {
  let weakest = 'grammar'
  let minScore = skillScores['grammar'] ?? 100
  const tracks: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
  for (const t of tracks) {
    if ((skillScores[t] ?? 0) < minScore) {
      minScore = skillScores[t] ?? 0
      weakest = t
    }
  }
  return { skill: weakest, score: minScore }
}

function computeStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0
  const uniqueDays = [...new Set(sessions.map((s) => s.date.split('T')[0]))].sort().reverse()
  let streak = 0
  const today = new Date()
  for (let i = 0; i < uniqueDays.length; i++) {
    const expected = new Date(today)
    expected.setDate(expected.getDate() - i)
    const expectedStr = expected.toISOString().split('T')[0]
    if (uniqueDays[i] === expectedStr) streak++
    else break
  }
  return streak
}

function hasOutputToday(sessions: StudySession[]): boolean {
  const todayStr = new Date().toISOString().split('T')[0]
  return sessions.some((s) => s.date.startsWith(todayStr) && s.outputDone)
}

function todayDateString(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const SKILL_TRACKS: Array<{ key: SkillTrack; name: string }> = [
  { key: 'grammar', name: 'Grammar' },
  { key: 'vocabulary', name: 'Vocabulary' },
  { key: 'listening', name: 'Listening' },
  { key: 'speaking', name: 'Speaking' },
  { key: 'writing', name: 'Writing' },
]

function barColor(score: number, theme: ReturnType<typeof useTheme>): string {
  if (score >= 60) return theme.colors.status.success
  if (score >= 30) return theme.colors.status.warning
  return theme.colors.status.error
}

function SkillBar({ name, level, score, theme }: { name: string; level: string; score: number; theme: ReturnType<typeof useTheme> }) {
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

// ── Empty State ────────────────────────────────────────────────────

function OnboardingState() {
  const todayStr = todayDateString()
  return (
    <Box flexDirection="column">
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text>{todayStr}</Text>
      </Box>
      <EmptyState
        title="Welcome to English OS"
        description="Press Enter to create your learner profile and open today's plan."
        hint="Type start in the command palette or press Enter to begin."
      />
    </Box>
  )
}

// ── Main Screen ────────────────────────────────────────────────────

export function DashboardScreen() {
  const { profile, progress, sessions } = useAppData()
  const { columns } = useWindowSize()
  const isWide = columns >= 100
  const theme = useTheme()
  const todayStr = todayDateString()

  if (!profile || !progress) {
    return <OnboardingState />
  }

  const level = overallLevel(progress.skillScores)
  const weakest = findWeakestSkill(progress.skillScores)
  const streak = computeStreak(sessions)
  const outputToday = hasOutputToday(sessions)
  const outputColor = outputToday ? theme.colors.status.success : theme.colors.status.error
  const outputLabel = outputToday ? 'done' : 'missing'

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* Header */}
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text color={theme.colors.text.secondary}>{todayStr}</Text>
        </Box>
        <Box columnGap={2}>
          <Text>
            Level <Badge variant="info">{level}</Badge>
          </Text>
          <Text>
            Streak{' '}
            <Badge variant="success">
              {streak} day{streak === 1 ? '' : 's'}
            </Badge>
          </Text>
          <Text>
            Output today:{' '}
            <Text color={outputColor}>{outputLabel}</Text>
          </Text>
        </Box>
      </Box>

      {/* Main panels */}
      <Box flexDirection={isWide ? 'row' : 'column'} gap={2} marginBottom={1}>
        {/* Skills */}
        <Panel title="Skills">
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

        {/* Today */}
        <Panel title="Today">
          <Box flexDirection="column">
            <Text>
              1. Practice your weakest skill:{' '}
              <Text color={theme.colors.focus.active}>{capitalize(weakest.skill)}</Text>
            </Text>
            <Text>2. Study a lesson</Text>
            <Text>3. Produce output (speaking or writing)</Text>
            <Text>4. Log your session</Text>
            <Text color={theme.colors.text.secondary}>Estimated: 60 min</Text>
            <Box marginTop={1}>
              <Badge variant="warning">Output required today!</Badge>
            </Box>
            <Box marginTop={1}>
              <Text color={theme.colors.focus.active}>Press Enter to run: start</Text>
            </Box>
          </Box>
        </Panel>
      </Box>

      {/* Weak spots */}
      <Panel title="Weak spots">
        <Box flexDirection="column">
          <Text>
            {capitalize(weakest.skill)}:{' '}
            <Text color={barColor(weakest.score, theme)}>{weakest.score} pts</Text>
            {' \u2014 '}
            <Text color={theme.colors.focus.active}>eng practice {weakest.skill}</Text>
          </Text>
          <Text color={theme.colors.text.secondary}>
            Open &quot;:&quot; and type the command to run it here.
          </Text>
        </Box>
      </Panel>

      {/* Footer */}
      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [Enter] Run start  [:] Command  [L] Lessons  [S] Speak  [W] Write  [T] Stats  [R] Review  [C] Config  [G] Log  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
