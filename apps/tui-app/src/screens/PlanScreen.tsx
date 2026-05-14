import React from 'react'
import { Box, Text, useWindowSize } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'
import type { PlanTask, SkillTrack } from '../types.js'

function todayDateString(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function trackVariant(track: SkillTrack): 'info' | 'success' | 'warning' {
  switch (track) {
    case 'grammar':
      return 'info'
    case 'vocabulary':
      return 'success'
    case 'listening':
      return 'warning'
    case 'speaking':
      return 'warning'
    case 'writing':
      return 'info'
  }
}

const TRACK_LABELS: Record<SkillTrack, string> = {
  grammar: 'Grammar',
  vocabulary: 'Vocab',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}

function taskSymbol(type: PlanTask['type']): string {
  switch (type) {
    case 'review':
      return '↻'
    case 'lesson':
      return '☰'
    case 'output':
      return '✦'
    case 'practice':
      return '◉'
    case 'watch':
      return '▶'
    case 'read':
      return '☷'
  }
}

function taskLabel(type: PlanTask['type']): string {
  switch (type) {
    case 'review':
      return 'Review'
    case 'lesson':
      return 'Lesson'
    case 'output':
      return 'Output'
    case 'practice':
      return 'Practice'
    case 'watch':
      return 'Watch'
    case 'read':
      return 'Read'
  }
}

function taskVariant(type: PlanTask['type']): 'info' | 'success' | 'warning' | 'error' {
  switch (type) {
    case 'review':
      return 'warning'
    case 'lesson':
      return 'info'
    case 'output':
      return 'success'
    case 'practice':
      return 'info'
    case 'watch':
      return 'info'
    case 'read':
      return 'info'
  }
}

export function PlanScreen() {
  const { profile, progress, plan } = useAppData()
  const { columns } = useWindowSize()
  const isWide = columns >= 100
  const theme = useTheme()
  const todayStr = todayDateString()

  if (!profile || !progress) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text>{todayStr}</Text>
        </Box>
        <EmptyState
          title="Welcome to English OS"
          description="Create your learner profile to get a personalized daily plan."
          hint="Run eng start to begin your first session."
        />
      </Box>
    )
  }

  if (!plan || plan.tasks.length === 0) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text>{todayStr}</Text>
        </Box>
        <EmptyState
          title="No plan for today"
          description="Run eng start to generate today's plan."
        />
      </Box>
    )
  }

  const tasks = plan.tasks
  const totalMinutes = plan.estimatedMinutes

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>Today's Plan</Text>
          <Text color={theme.colors.text.secondary}>{todayStr}</Text>
        </Box>
        <Text color={theme.colors.text.secondary}>
          {tasks.length} tasks · {totalMinutes} min total
        </Text>
      </Box>

      <Panel title="Today's Tasks">
        <Box flexDirection="column">
          {tasks.map((task) => {
            const symbol = taskSymbol(task.type)
            const label = taskLabel(task.type)
            const variant = taskVariant(task.type)
            return (
              <Box key={task.id} columnGap={isWide ? 3 : 1} justifyContent="space-between">
                <Box columnGap={1} flexGrow={1}>
                  <Text color={theme.colors.text.secondary}>{symbol}</Text>
                  <Text>{task.description}</Text>
                </Box>
                <Box columnGap={1}>
                  <Badge variant={variant}>{label}</Badge>
                  {task.track ? (
                    <Badge variant={trackVariant(task.track)}>{TRACK_LABELS[task.track]}</Badge>
                  ) : null}
                  <Text color={theme.colors.text.secondary}>{task.estimatedMinutes}m</Text>
                </Box>
              </Box>
            )
          })}
        </Box>
      </Panel>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [Enter] Start lesson  [S] Speak  [W] Write  [L] Lessons  [G] Log
        </Text>
      </Box>
    </Box>
  )
}
