import React, { useEffect, useMemo } from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  Badge,
  EmptyState,
  useTheme,
  useScopedInputInRegion,
  useNavigationActions,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'
import type { Lesson, SkillTrack, CefrLevel } from '../types.js'

function todayDateString(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

const TRACK_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const TRACK_LABEL: Record<SkillTrack, string> = {
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  listening: 'Listening',
  speaking: 'Speaking',
  writing: 'Writing',
}
const LEVEL_ORDER: CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2']

function levelIndex(level: CefrLevel): number {
  return LEVEL_ORDER.indexOf(level)
}

function lessonSort(a: Lesson, b: Lesson): number {
  const levelDelta = levelIndex(a.level) - levelIndex(b.level)
  if (levelDelta !== 0) return levelDelta
  return a.title.localeCompare(b.title)
}

function asRows(lessons: Lesson[]): Array<{ track: SkillTrack; lesson: Lesson }> {
  const rows: Array<{ track: SkillTrack; lesson: Lesson }> = []
  for (const track of TRACK_ORDER) {
    const trackLessons = lessons.filter((l) => l.track === track).sort(lessonSort)
    for (const lesson of trackLessons) {
      rows.push({ track, lesson })
    }
  }
  return rows
}

export function LessonsScreen() {
  const {
    profile,
    progress,
    lessons,
    selectedLessonId,
    setSelectedLessonId,
  } = useAppData()
  let push: ((screenId: string) => void) | null = null
  try {
    push = useNavigationActions().push
  } catch {
    push = null
  }
  const theme = useTheme()
  const todayStr = todayDateString()

  const filtered = useMemo(() => {
    if (!profile || lessons.length === 0) return lessons
    const maxIdx = levelIndex(profile.currentLevel)
    if (maxIdx === -1) return lessons
    return lessons.filter((l) => levelIndex(l.level) <= maxIdx)
  }, [lessons, profile])

  const rows = useMemo(() => asRows(filtered), [filtered])
  const selected = rows.find((r) => r.lesson.id === selectedLessonId) ?? rows[0]

  useEffect(() => {
    if (!selected) return
    if (selectedLessonId !== selected.lesson.id) {
      setSelectedLessonId(selected.lesson.id)
    }
  }, [selectedLessonId, selected, setSelectedLessonId])

  useScopedInputInRegion((event) => {
    const { key } = event
    if (rows.length === 0) return
    const currentIndex = Math.max(0, rows.findIndex((r) => r.lesson.id === selectedLessonId))

    if (key.upArrow) {
      const next = Math.max(0, currentIndex - 1)
      setSelectedLessonId(rows[next].lesson.id)
      event.stopPropagation()
      return
    }

    if (key.downArrow) {
      const next = Math.min(rows.length - 1, currentIndex + 1)
      setSelectedLessonId(rows[next].lesson.id)
      event.stopPropagation()
      return
    }

    if (key.return) {
      setSelectedLessonId(rows[currentIndex].lesson.id)
      push?.('lesson-detail')
      event.stopPropagation()
    }
  }, 'navigation', 'content', {
    priority: 40,
    deps: [push, rows, selectedLessonId, setSelectedLessonId],
  })

  if (!profile || !progress) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between">
          <Text bold>English OS 2.0</Text>
          <Text>{todayStr}</Text>
        </Box>
        <EmptyState
          title="No Lessons Available"
          description="Create your learner profile to access lesson content."
          hint="Run eng start to set up your profile."
        />
      </Box>
    )
  }

  if (lessons.length === 0) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between" marginBottom={1}>
          <Text bold>Lessons</Text>
          <Text color={theme.colors.text.secondary}>{todayStr}</Text>
        </Box>
        <EmptyState
          title="No lessons available"
          description="Import a content pack to get started: eng content import &lt;pack-path&gt;"
          hint="Run eng content list to see available packs."
        />
      </Box>
    )
  }

  if (filtered.length === 0) {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Box justifyContent="space-between" marginBottom={1}>
          <Text bold>Lessons</Text>
          <Text color={theme.colors.text.secondary}>{todayStr}</Text>
        </Box>
        <EmptyState
          title="No lessons for your level"
          description="All available lessons are above your current CEFR level."
          hint="Complete current lessons to unlock higher-level content."
        />
      </Box>
    )
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Box justifyContent="space-between">
          <Text bold>Lessons</Text>
          <Text color={theme.colors.text.secondary}>{todayStr}</Text>
        </Box>
        <Box columnGap={2}>
          <Text>
            Level <Badge variant="info">{profile.currentLevel}</Badge>
          </Text>
          <Text color={theme.colors.text.secondary}>{filtered.length} of {lessons.length} lessons</Text>
        </Box>
      </Box>

      <Box marginBottom={1}>
        <Text color={theme.colors.focus.active}>
          Selected: {selected.lesson.title}
        </Text>
      </Box>

      <Box flexDirection="column" gap={1} marginBottom={1}>
        {TRACK_ORDER.map((track) => {
          const trackLessons = filtered.filter((l) => l.track === track).sort(lessonSort)
          return (
            <Panel key={track} title={TRACK_LABEL[track]}>
              <Box flexDirection="column">
                {trackLessons.map((lesson) => {
                  const isSelected = lesson.id === selected.lesson.id
                  const isDone = progress.completedTopics.includes(lesson.id)
                  const checkState = progress.lessonChecklistState[lesson.id] ?? []
                  const completedChecklist = lesson.checklist.length > 0
                    ? checkState.length >= lesson.checklist.length
                    : false
                  const displayTags = lesson.tags.slice(0, 2)

                  return (
                    <Box key={lesson.id} justifyContent="space-between" columnGap={1}>
                      <Box columnGap={1}>
                        <Text color={isSelected ? theme.colors.focus.active : undefined}>
                          {isSelected ? '>' : ' '} {lesson.title}
                        </Text>
                        {displayTags.map((tag: string) => (
                          <Badge key={tag} variant="info">{tag}</Badge>
                        ))}
                      </Box>
                      <Box columnGap={1}>
                        <Badge variant="info">{lesson.level}</Badge>
                        <Text color={theme.colors.text.secondary}>{lesson.estimatedMinutes}m</Text>
                        <Badge variant={isDone || completedChecklist ? 'success' : 'warning'}>
                          {isDone || completedChecklist ? 'completed' : 'pending'}
                        </Badge>
                      </Box>
                    </Box>
                  )
                })}
                {trackLessons.length === 0 ? (
                  <Text color={theme.colors.text.secondary}>No lessons yet</Text>
                ) : null}
              </Box>
            </Panel>
          )
        })}
      </Box>

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [↑↓] Navigate  [Enter] Open  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
