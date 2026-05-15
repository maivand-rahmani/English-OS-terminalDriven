import React from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from 'runeframe'
import { useAppData } from '../context/index.js'
import type { SkillTrack, MistakePattern } from '../types.js'

const SKILL_TRACKS: Array<{ key: SkillTrack; name: string }> = [
  { key: 'grammar', name: 'Grammar' },
  { key: 'vocabulary', name: 'Vocabulary' },
  { key: 'listening', name: 'Listening' },
  { key: 'speaking', name: 'Speaking' },
  { key: 'writing', name: 'Writing' },
]

function trackLabel(track: SkillTrack): string {
  const labels: Record<SkillTrack, string> = {
    grammar: 'grammar',
    vocabulary: 'vocabulary',
    listening: 'listening',
    speaking: 'speaking',
    writing: 'writing',
  }
  return labels[track]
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

function SkillBar({
  name,
  level,
  score,
  theme,
  isWeakest,
}: {
  name: string
  level: string
  score: number
  theme: ReturnType<typeof useTheme>
  isWeakest: boolean
}) {
  const barWidth = 18
  const filled = Math.round((score / 100) * barWidth)
  const empty = barWidth - filled
  const color = barColor(score, theme)
  const bar = '\u2588'.repeat(Math.max(0, filled)) + '\u2591'.repeat(Math.max(0, empty))
  const indicator = isWeakest ? ' <-- weakest' : ''
  return (
    <Text>
      <Text bold={isWeakest}>{name.padEnd(11)}</Text>
      <Text>{level.padEnd(4)}</Text>
      <Text color={color}>{String(score).padStart(3)} </Text>
      <Text color={color}>{bar}</Text>
      <Text color={theme.colors.status.error}>{indicator}</Text>
    </Text>
  )
}

function topPatterns(patterns: MistakePattern[], limit = 5): MistakePattern[] {
  return [...patterns].sort((a, b) => b.count - a.count).slice(0, limit)
}

function NoProfileState() {
  return (
    <EmptyState
      title="Create a profile to view weak spots"
      description="Profiles track your skill scores and mistakes."
      hint="Press Enter to run eng start and create your profile."
    />
  )
}

function NoProgressState() {
  return (
    <EmptyState
      title="No weak spots yet"
      description="Complete some lessons and exercises to see your weak areas here."
      hint="Open the command line and type: eng start"
    />
  )
}

export function WeakSpotsScreen() {
  const { profile, progress, mistakePatterns, mistakes } = useAppData()
  const theme = useTheme()

  if (!profile) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <NoProfileState />
      </Box>
    )
  }

  if (!progress || !profile) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <NoProgressState />
      </Box>
    )
  }

  const skills = SKILL_TRACKS.map((t) => ({
    key: t.key,
    name: t.name,
    score: progress.skillScores[t.key] ?? 0,
    level: scoreToCefr(progress.skillScores[t.key] ?? 0),
  })).sort((a, b) => a.score - b.score)

  const weakest = skills[0]
  const weakCount = skills.filter((s) => s.score < 60).length
  const topPatternsList = topPatterns(mistakePatterns ?? [])
  const unresolvedMistakes = (mistakes ?? []).filter((m) => !m.resolved).length

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between" marginBottom={1}>
        <Text bold>Weak Spots</Text>
        <Text color={theme.colors.text.secondary}>
          {weakCount > 0 ? `${weakCount} weak area${weakCount === 1 ? '' : 's'}` : 'No weak areas'}
          {' \u00B7 '}
          {unresolvedMistakes} unresolved mistake{unresolvedMistakes === 1 ? '' : 's'}
        </Text>
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Panel title="Skill Weaknesses">
          {skills.map((s) => (
            <SkillBar
              key={s.key}
              name={s.name}
              level={s.level}
              score={s.score}
              theme={theme}
              isWeakest={s.key === weakest.key && s.score < 60}
            />
          ))}
        </Panel>
      </Box>

      {topPatternsList.length > 0 ? (
        <Box flexDirection="column" marginBottom={1}>
          <Panel title="Top Mistake Patterns">
            <Box flexDirection="column">
              {topPatternsList.map((pattern) => (
                <Box key={pattern.pattern} flexDirection="column" marginBottom={1}>
                  <Text>
                    <Text color={theme.colors.status.error}>{'\u2718'} </Text>
                    <Text bold>{pattern.pattern}</Text>
                    <Text color={theme.colors.text.secondary}>
                      {' '}({pattern.count}x)
                    </Text>
                  </Text>
                  {pattern.examples.length > 0 ? (
                    <Box marginLeft={3}>
                      <Text color={theme.colors.text.secondary} italic>
                        {pattern.examples[0]}
                      </Text>
                    </Box>
                  ) : null}
                </Box>
              ))}
            </Box>
          </Panel>
        </Box>
      ) : null}

      {weakCount > 0 ? (
        <Box flexDirection="column" marginBottom={1}>
          <Panel title="Recommendation">
            <Text>
              Practice <Text bold color={theme.colors.focus.active}>{weakest.name.toLowerCase()}</Text>
              {' \u2014 '}
              <Text color={theme.colors.focus.active}>eng practice {trackLabel(weakest.key)}</Text>
            </Text>
            {topPatternsList.length > 0 ? (
              <Text color={theme.colors.text.secondary}>
                Review: {topPatternsList[0].pattern}
              </Text>
            ) : null}
          </Panel>
        </Box>
      ) : null}

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          {`[Enter] Practice ${weakCount > 0 ? weakest.name.toLowerCase() : 'weakest skill'}  [H] Weak Spots  [:] Command  [Esc] Back`}
        </Text>
      </Box>
    </Box>
  )
}
