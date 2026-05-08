import { Box, Text, useWindowSize } from 'ink'
import { format } from 'date-fns'
import type { Profile } from '../../core/schemas/profile.js'
import type { Progress, StudySession } from '../../core/schemas/progress.js'
import type { Config } from '../../core/schemas/config.js'
import { overallLevel, scoreToCefr } from '../../core/progress/levels.js'
import { findWeakestSkill } from '../../core/progress/weakSpots.js'
import { SkillBar } from '../components/SkillBar.js'
import { theme } from '../theme.js'

export interface DashboardScreenProps {
  profile: Profile | null
  progress: Progress | null
  sessions: StudySession[]
  _config?: Config
  isCreatingProfile?: boolean
  onboardingCommand?: string
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function isToday(dateStr: string): boolean {
  const today = new Date()
  const date = new Date(dateStr)
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  )
}

function computeStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0
  const uniqueDays = new Set(sessions.map((s) => s.date.split('T')[0]))
  const dates = [...uniqueDays].sort().reverse()
  let streak = 0
  const today = new Date()
  for (let i = 0; i < dates.length; i++) {
    const expected = new Date(today)
    expected.setDate(expected.getDate() - i)
    const expectedStr = expected.toISOString().split('T')[0]
    if (dates[i] === expectedStr) {
      streak++
    } else {
      break
    }
  }
  return streak
}

function hasOutputToday(sessions: StudySession[]): boolean {
  return sessions.some((s) => isToday(s.date) && s.outputDone)
}

const SKILL_TRACKS: Array<{ key: string; name: string }> = [
  { key: 'grammar', name: 'Grammar' },
  { key: 'vocabulary', name: 'Vocabulary' },
  { key: 'listening', name: 'Listening' },
  { key: 'speaking', name: 'Speaking' },
  { key: 'writing', name: 'Writing' },
]

export function DashboardScreen({
  profile,
  progress,
  sessions,
  isCreatingProfile = false,
  onboardingCommand = 'Press Enter here or type start in the TUI command line.',
}: DashboardScreenProps) {
  const { columns } = useWindowSize()
  const isWide = columns >= 100
  const todayStr = format(new Date(), 'EEE, MMM d')

  // --- No profile: onboarding hint ---
  if (!profile || !progress) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text color={theme.secondary}>{todayStr}</Text>
        </Box>
        <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor="gray">
          <Text>Welcome to English OS!</Text>
          <Text>Press Enter to create your learner profile here and open today's plan.</Text>
          <Text>{onboardingCommand}</Text>
          {isCreatingProfile && (
            <Text color={theme.warning}>Creating your learner profile...</Text>
          )}
        </Box>
        <Box marginTop={1}>
          <Text color={theme.secondary}>[Enter] Create profile  [:] Command  [Q] Quit</Text>
        </Box>
      </Box>
    )
  }

  const level = overallLevel(progress.skillScores)
  const weakest = findWeakestSkill(progress.skillScores)
  const streak = computeStreak(sessions)
  const outputToday = hasOutputToday(sessions)

  return (
    <Box flexDirection="column">
      {/* --- Header --- */}
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text color={theme.secondary}>{todayStr}</Text>
        </Box>
        <Text>
          Level {level}  Streak {streak} day{streak === 1 ? '' : 's'}  Output today:{' '}
          <Text color={outputToday ? theme.success : theme.error}>
            {outputToday ? 'done' : 'missing'}
          </Text>
        </Text>
      </Box>

      {/* --- Main panels --- */}
      <Box flexDirection={isWide ? 'row' : 'column'} gap={2} marginBottom={1}>
        {/* Skills panel */}
        <Box flexDirection="column" paddingX={1} borderStyle="round" borderColor={theme.secondary}>
          <Text bold color={theme.focus}>
            Skills
          </Text>
          {SKILL_TRACKS.map((t) => (
            <SkillBar
              key={t.key}
              name={t.name}
              level={scoreToCefr(progress.skillScores[t.key as keyof typeof progress.skillScores] ?? 0)}
              score={progress.skillScores[t.key as keyof typeof progress.skillScores] ?? 0}
            />
          ))}
        </Box>

        {/* Today panel */}
        <Box flexDirection="column" paddingX={1} borderStyle="round" borderColor={theme.secondary}>
          <Text bold color={theme.focus}>
            Today
          </Text>
          <Text>
            1. Practice your weakest skill:{' '}
            <Text color={theme.focus}>{capitalize(weakest.skill)}</Text>
          </Text>
          <Text>2. Study a lesson</Text>
          <Text>3. Produce output (speaking or writing)</Text>
          <Text>4. Log your session</Text>
          <Text dimColor>Estimated: 60 min</Text>
          <Text color={theme.warning}>Output required today!</Text>
          <Text color={theme.focus}>Press Enter to run: start</Text>
        </Box>
      </Box>

      {/* --- Weak spots --- */}
      <Box flexDirection="column" paddingX={1} borderStyle="round" borderColor={theme.secondary}>
        <Text bold color={theme.focus}>
          Weak spots
        </Text>
        <Text>
          {capitalize(weakest.skill)}: {weakest.score} pts —{' '}
          <Text color={theme.focus}>eng practice {weakest.skill}</Text>
        </Text>
        <Text color={theme.secondary}>Open ":" and type the command exactly as shown to run it here.</Text>
      </Box>

      {/* --- Footer --- */}
      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Run start  [:] Command  [L] Lessons  [S] Speak  [W] Write  [T] Stats  [R] Review  [C] Config  [G] Log  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
