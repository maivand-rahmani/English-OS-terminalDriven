import { Box, Text } from 'ink'
import { format } from 'date-fns'
import { useEffect, useState } from 'react'
import { join } from 'node:path'
import { z } from 'zod'
import type { Progress, StudySession, Mistake } from '../../core/schemas/progress.js'
import { MistakeSchema } from '../../core/schemas/progress.js'
import { readJSON } from '../../core/storage/jsonStore.js'
import {
  computeStreak,
  getWeeklyMinutes,
  getOutputDaysThisWeek,
  getWeeklySpeakingMinutes,
  getWeeklyWritingWords,
  getTopWeakTopics,
  getRecommendedAction,
  getInProgressTopics,
} from '../../core/stats/metrics.js'
import { overallLevel, scoreToCefr } from '../../core/progress/levels.js'
import { findWeakestSkill } from '../../core/progress/weakSpots.js'
import { getDueMistakes } from '../../core/progress/mistakes.js'
import { SkillBar } from '../components/SkillBar.js'
import { theme } from '../theme.js'

export interface StatsScreenProps {
  progress: Progress | null
  sessions: StudySession[]
  dataDir: string
}

const SKILL_TRACKS: Array<{ key: string; name: string }> = [
  { key: 'grammar', name: 'Grammar' },
  { key: 'vocabulary', name: 'Vocabulary' },
  { key: 'listening', name: 'Listening' },
  { key: 'speaking', name: 'Speaking' },
  { key: 'writing', name: 'Writing' },
]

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

function hasOutputToday(sessions: StudySession[]): boolean {
  return sessions.some((s) => isToday(s.date) && s.outputDone)
}

export function StatsScreen({ progress, sessions, dataDir }: StatsScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')

  const [mistakes, setMistakes] = useState<Mistake[]>([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      const data = await readJSON(
        join(dataDir, 'mistakes.json'),
        z.array(MistakeSchema),
        [],
      )
      if (!cancelled) {
        setMistakes(data)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [dataDir])

  // --- No progress: empty state ---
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
          <Text>No progress data yet.</Text>
          <Text>Complete a lesson or practice session to see your stats.</Text>
        </Box>
        <Box marginTop={1}>
          <Text color={theme.secondary}>
            [Enter] Run stats  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
          </Text>
        </Box>
      </Box>
    )
  }

  const level = overallLevel(progress.skillScores)
  const weakest = findWeakestSkill(progress.skillScores)
  const streak = computeStreak(sessions)
  const outputDoneToday = hasOutputToday(sessions)
  const weeklyMinutes = getWeeklyMinutes(sessions)
  const outputDays = getOutputDaysThisWeek(sessions)
  const speakingMinutes = getWeeklySpeakingMinutes(sessions)
  const writingWords = getWeeklyWritingWords(sessions)
  const dueMistakes = getDueMistakes(mistakes)
  const inProgressTopics = getInProgressTopics(
    sessions,
    progress.completedTopics,
  )
  const topWeakTopics = getTopWeakTopics(mistakes, 4)
  const recommendation = getRecommendedAction({
    weakestSkill: weakest.skill,
    skillScore: weakest.score,
    dueMistakesCount: dueMistakes.length,
    outputDoneToday,
    inProgressTopics,
  })

  return (
    <Box flexDirection="column">
      {/* --- Header --- */}
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text color={theme.secondary}>{todayStr}</Text>
        </Box>
        <Text>
          Level{' '}
          <Text color={theme.focus}>{level}</Text>
          {'  '}Streak{' '}
          <Text color={theme.info}>{streak}</Text>
          {' '}day{streak === 1 ? '' : 's'}
          {'  '}Output today:{' '}
          <Text color={outputDoneToday ? theme.success : theme.error}>
            {outputDoneToday ? 'done' : 'missing'}
          </Text>
        </Text>
      </Box>

      {/* --- Skill scores --- */}
      <Box
        flexDirection="column"
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
        marginBottom={1}
      >
        <Text bold color={theme.focus}>
          Skill scores
        </Text>
        {SKILL_TRACKS.map((t) => (
          <SkillBar
            key={t.key}
            name={t.name}
            level={scoreToCefr(
              progress.skillScores[
                t.key as keyof typeof progress.skillScores
              ] ?? 0,
            )}
            score={
              progress.skillScores[
                t.key as keyof typeof progress.skillScores
              ] ?? 0
            }
          />
        ))}
      </Box>

      {/* --- Weekly stats --- */}
      <Box
        flexDirection="column"
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
        marginBottom={1}
      >
        <Text bold color={theme.focus}>
          This week
        </Text>
        <Text>
          Total minutes:{' '}
          <Text color={theme.info}>{weeklyMinutes}</Text>
        </Text>
        <Text>
          Output days:{' '}
          <Text color={theme.info}>{outputDays}</Text>
        </Text>
        <Text>
          Speaking minutes:{' '}
          <Text color={theme.info}>{speakingMinutes}</Text>
        </Text>
        <Text>
          Writing words:{' '}
          <Text color={theme.info}>{writingWords}</Text>
        </Text>
      </Box>

      {/* --- Weak topics --- */}
      <Box
        flexDirection="column"
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
        marginBottom={1}
      >
        <Text bold color={theme.focus}>
          Weak topics
        </Text>
        {topWeakTopics.length === 0 ? (
          <Text dimColor>No mistake patterns yet. Keep practicing!</Text>
        ) : (
          topWeakTopics.map((t) => (
            <Text key={t.pattern}>
              <Text color={theme.warning}>{capitalize(t.pattern)}</Text>
              {'  '}
              <Text dimColor>({t.count} mistake{t.count > 1 ? 's' : ''})</Text>
            </Text>
          ))
        )}
        {dueMistakes.length > 0 && (
          <Box marginTop={1}>
            <Text color={theme.error}>
              {dueMistakes.length} mistake{dueMistakes.length > 1 ? 's' : ''}{' '}
              due for review
            </Text>
          </Box>
        )}
      </Box>

      {/* --- Recommended action --- */}
      <Box
        flexDirection="column"
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
        marginBottom={1}
      >
        <Text bold color={theme.focus}>
          Next step
        </Text>
        <Box flexDirection="row" gap={1}>
          <Text color={theme.info}>
            [{capitalize(recommendation.action)}]
          </Text>
          <Text>{recommendation.suggestion}</Text>
        </Box>
      </Box>

      {/* --- Footer --- */}
      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Run stats  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
