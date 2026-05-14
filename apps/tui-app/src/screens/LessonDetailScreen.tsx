import React, { useEffect, useMemo, useState } from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
  useScopedInputInRegion,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'

function checkedItems(
  lessonId: string,
  completedTopics: string[],
  checklistState: Record<string, string[]>,
  checklistIds: string[],
): Set<string> {
  if (completedTopics.includes(lessonId)) {
    return new Set(checklistIds)
  }
  return new Set(checklistState[lessonId] ?? [])
}

export function LessonDetailScreen() {
  const {
    profile,
    progress,
    lessons,
    selectedLessonId,
    setSelectedLessonId,
  } = useAppData()
  const theme = useTheme()

  const lesson = useMemo(() => {
    if (!selectedLessonId) return null
    return lessons.find((l) => l.id === selectedLessonId) ?? null
  }, [lessons, selectedLessonId])

  const checklistIds = lesson?.checklist.map((item: { id: string }) => item.id) ?? []
  const [cursor, setCursor] = useState(0)
  const [localChecked, setLocalChecked] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!lesson || !progress) {
      setLocalChecked(new Set())
      return
    }
    setLocalChecked(
      checkedItems(
        lesson.id,
        progress.completedTopics,
        progress.lessonChecklistState,
        checklistIds,
      ),
    )
    setCursor(0)
  }, [lesson, progress, checklistIds.join('|')])

  useScopedInputInRegion((event) => {
    const { key } = event
    if (!lesson || lesson.checklist.length === 0) return
    if (key.upArrow) {
      setCursor((c) => Math.max(0, c - 1))
      event.stopPropagation()
      return
    }
    if (key.downArrow) {
      setCursor((c) => Math.min(lesson.checklist.length - 1, c + 1))
      event.stopPropagation()
      return
    }
    if (key.return) {
      const item = lesson.checklist[cursor]
      if (!item) return
      setLocalChecked((prev) => {
        const next = new Set(prev)
        if (next.has(item.id)) next.delete(item.id)
        else next.add(item.id)
        return next
      })
      event.stopPropagation()
    }
  }, 'navigation', 'content', {
    priority: 40,
    deps: [cursor, lesson],
  })

  if (!profile || !progress) {
    return (
      <EmptyState
        title="Create a profile to view lessons"
        description="Run eng start to create your learner profile first."
        hint="Once a profile exists, you can open and complete lessons."
      />
    )
  }

  if (!selectedLessonId) {
    return (
      <EmptyState
        title="Select a lesson from the Lessons screen to view details"
        description="Open the Lessons screen and choose a lesson first."
        hint="Use [L] to open lessons and press Enter on a lesson."
      />
    )
  }

  if (!lesson) {
    return (
      <EmptyState
        title="Lesson not found"
        description={`No lesson matches the ID "${selectedLessonId}".`}
        hint="Open the Lessons screen to browse available lessons."
      />
    )
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Text bold>Lesson Detail</Text>
        <Box columnGap={1}>
          <Text>{lesson.title}</Text>
          <Badge variant="info">{lesson.level}</Badge>
          <Badge variant="info">{lesson.track}</Badge>
          <Text color={theme.colors.text.secondary}>{lesson.estimatedMinutes}m</Text>
        </Box>
      </Box>

      <Panel title="Lesson Content">
        <Box flexDirection="column">
          <Text>{lesson.explanation.english}</Text>
          {lesson.explanation.russianHint ? (
            <Box marginTop={1}>
              <Text color={theme.colors.text.secondary}>RU hint: {lesson.explanation.russianHint}</Text>
            </Box>
          ) : null}
          {lesson.examples.length > 0 ? (
            <Box flexDirection="column" marginTop={1}>
              {lesson.examples.map((example: { english: string }, i: number) => (
                <Text key={i} color={theme.colors.text.secondary}>
                  {i + 1}. {example.english}
                </Text>
              ))}
            </Box>
          ) : null}
        </Box>
      </Panel>

      <Panel title="Checklist">
        <Box flexDirection="column">
          {lesson.checklist.length === 0 ? (
            <Text color={theme.colors.text.secondary}>No checklist items for this lesson</Text>
          ) : (
            lesson.checklist.map((item: { id: string; label: string }, i: number) => {
              const isCompleted = localChecked.has(item.id)
              const isCursor = i === cursor
              return (
                <Text key={item.id} color={isCursor ? theme.colors.focus.active : undefined}>
                  <Text
                    color={
                      isCompleted
                        ? theme.colors.status.success
                        : theme.colors.text.secondary
                    }
                  >
                    {isCompleted ? '✓' : '○'}
                  </Text>{' '}
                  {isCursor ? '>' : ' '} {item.label}
                </Text>
              )
            })
          )}
        </Box>
      </Panel>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [↑↓] Select item  [Enter] Toggle  [Esc] Back to Lessons
        </Text>
      </Box>
    </Box>
  )
}
