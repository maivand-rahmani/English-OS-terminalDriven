import React, { useMemo, useState } from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  useTheme,
  useScopedInputInRegion,
  useNavigationActions,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'

interface StudyMode {
  id: string
  title: string
  description: string
  targetScreen: string
  active: boolean
}

export function ModeScreen() {
  const { sessions, mistakes, plan } = useAppData()
  const theme = useTheme()
  let push: ((screenId: string) => void) | null = null
  try {
    push = useNavigationActions().push
  } catch {
    push = null
  }

  const hasOutputToday = sessions.some((s) => s.date.slice(0, 10) === new Date().toISOString().slice(0, 10) && s.outputDone)
  const dueMistakes = mistakes.filter((m) => !m.resolved).length

  const modes = useMemo<StudyMode[]>(() => [
    {
      id: 'plan',
      title: 'Plan Mode',
      description: `Follow today's task list (${plan?.tasks.length ?? 0} tasks).`,
      targetScreen: 'plan',
      active: true,
    },
    {
      id: 'lesson',
      title: 'Lesson Mode',
      description: 'Study structured lessons by track and CEFR level.',
      targetScreen: 'lessons',
      active: true,
    },
    {
      id: 'review',
      title: 'Review Mode',
      description: `${dueMistakes} unresolved mistakes waiting for review.`,
      targetScreen: 'review',
      active: dueMistakes > 0,
    },
    {
      id: 'output',
      title: 'Output Mode',
      description: hasOutputToday
        ? 'Output already completed today. Keep momentum with another output task.'
        : 'Output missing today. Complete speaking or writing now.',
      targetScreen: hasOutputToday ? 'write' : 'speak',
      active: true,
    },
  ], [plan?.tasks.length, dueMistakes, hasOutputToday])

  const [cursor, setCursor] = useState(0)

  useScopedInputInRegion((event) => {
    const { key } = event
    if (key.upArrow) {
      setCursor((c) => Math.max(0, c - 1))
      event.stopPropagation()
      return
    }
    if (key.downArrow) {
      setCursor((c) => Math.min(modes.length - 1, c + 1))
      event.stopPropagation()
      return
    }
    if (key.return) {
      push?.(modes[cursor].targetScreen)
      event.stopPropagation()
    }
  }, 'navigation', 'content', {
    priority: 40,
    deps: [cursor, modes, push],
  })

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box marginBottom={1}>
        <Text bold>Study Mode</Text>
      </Box>

      <Panel title="Mode Selection">
        <Box flexDirection="column">
          {modes.map((mode, i) => {
            const selected = i === cursor
            return (
              <Box key={mode.id} flexDirection="column" marginBottom={1}>
                <Box columnGap={1}>
                  <Text color={selected ? theme.colors.focus.active : undefined}>{selected ? '>' : ' '} {mode.title}</Text>
                  <Badge variant={mode.active ? 'success' : 'warning'}>{mode.active ? 'ready' : 'attention'}</Badge>
                </Box>
                <Text color={theme.colors.text.secondary}>{mode.description}</Text>
              </Box>
            )
          })}
        </Box>
      </Panel>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [↑↓] Select mode  [Enter] Open  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
