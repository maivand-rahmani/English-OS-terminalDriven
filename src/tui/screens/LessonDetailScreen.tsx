import { useState } from 'react'
import { Box, Text, useInput } from 'ink'
import { format } from 'date-fns'
import { join } from 'node:path'
import type { Lesson } from '../../core/content/schemas.js'
import type { Progress } from '../../core/schemas/progress.js'
import { readJSON, writeJSON } from '../../core/storage/jsonStore.js'
import { defaultProgress } from '../../core/storage/defaults.js'
import { ProgressSchema } from '../../core/schemas/progress.js'
import { recordLessonCompletion } from '../../core/progress/scoring.js'
import { theme } from '../theme.js'

export interface LessonDetailScreenProps {
  lesson: Lesson
  progress: Progress
  dataDir: string
  onBack: () => void
  onExit: () => void
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function LessonDetailScreen({
  lesson,
  progress: initialProgress,
  dataDir,
  onBack,
  onExit,
}: LessonDetailScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')
  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => {
    const saved = initialProgress.lessonChecklistState?.[lesson.id]
    return new Set(saved ?? [])
  })
  const [currentProgress, setCurrentProgress] = useState(initialProgress)

  const persistChecklist = async (next: Set<string>) => {
    try {
      const progressPath = join(dataDir, 'progress.json')
      const progress = await readJSON(progressPath, ProgressSchema, defaultProgress())
      const updated: Progress = {
        ...progress,
        lessonChecklistState: {
          ...progress.lessonChecklistState,
          [lesson.id]: Array.from(next),
        },
      }
      await writeJSON(progressPath, updated, ProgressSchema)
    } catch {
      // State stays in-memory even if write fails
    }
  }

  const toggleItem = (index: number) => {
    if (index < 0 || index >= lesson.checklist.length) return
    const item = lesson.checklist[index]
    const next = new Set(checkedItems)
    if (next.has(item.id)) {
      next.delete(item.id)
    } else {
      next.add(item.id)
    }
    setCheckedItems(next)
    void persistChecklist(next)
  }

  const markDone = async () => {
    try {
      const progressPath = join(dataDir, 'progress.json')
      const progress = await readJSON(progressPath, ProgressSchema, defaultProgress())
      const updated = recordLessonCompletion(progress, lesson.id, lesson.track)
      updated.lessonChecklistState = {
        ...updated.lessonChecklistState,
        [lesson.id]: Array.from(checkedItems),
      }
      await writeJSON(progressPath, updated, ProgressSchema)
      setCurrentProgress(updated)
    } catch {
      // Handle silently
    }
  }

  useInput((input, key) => {
    const lowerInput = input.toLowerCase()

    if (lowerInput === 'q') {
      onExit()
      return
    }

    if (key.escape || lowerInput === 'b') {
      onBack()
      return
    }

    if (key.return) {
      void markDone()
      return
    }

    const digitMatch = /^[1-9]$/.exec(lowerInput)
    if (digitMatch) {
      toggleItem(parseInt(digitMatch[0], 10) - 1)
    }
  })

  const isCompleted = currentProgress.completedTopics.includes(lesson.id)
  const checklistLen = lesson.checklist.length
  const maxChecklistKey = Math.min(checklistLen, 9)

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* Header */}
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      {/* Lesson title and metadata */}
      <Box flexDirection="column" marginTop={1}>
        <Text bold>{lesson.title}</Text>
        <Text>
          {capitalize(lesson.track)} | {lesson.level} | {lesson.estimatedMinutes} min
        </Text>
      </Box>

      {/* Content panel */}
      <Box
        flexDirection="column"
        marginTop={1}
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
      >
        {/* Russian hint */}
        {lesson.explanation.russianHint && (
          <Box marginBottom={1}>
            <Text color={theme.secondary}>{lesson.explanation.russianHint}</Text>
          </Box>
        )}

        {/* English explanation */}
        {lesson.explanation.english && (
          <Box marginBottom={1}>
            <Text>{lesson.explanation.english}</Text>
          </Box>
        )}

        {/* Examples */}
        {lesson.examples.length > 0 && (
          <Box flexDirection="column" marginBottom={1}>
            <Text bold color={theme.focus}>
              Examples
            </Text>
            {lesson.examples.map((ex, i) => (
              <Text key={i}>
                {'  '}{i + 1}. {ex.english}
                {ex.note && <Text color={theme.secondary}> ({ex.note})</Text>}
              </Text>
            ))}
          </Box>
        )}

        {/* Checklist */}
        {checklistLen > 0 && (
          <Box flexDirection="column" marginBottom={1}>
            <Text bold color={theme.focus}>
              Checklist
            </Text>
            {lesson.checklist.map((item, i) => {
              const isChecked = checkedItems.has(item.id)
              const keyLabel = i < 9 ? `${i + 1}` : ' '
              return (
                <Text key={item.id}   color={isChecked ? theme.success : undefined}>
                  {'  '}[{isChecked ? '\u2713' : ' '}] {keyLabel}. {item.label}
                  {item.required ? ' (required)' : ''}
                </Text>
              )
            })}
          </Box>
        )}

        {/* No checklist fallback */}
        {checklistLen === 0 && (
          <Box marginBottom={1}>
            <Text color={theme.secondary}>No checklist items for this lesson.</Text>
          </Box>
        )}

        {/* Completed marker */}
        {isCompleted && (
          <Box marginTop={1}>
            <Text color={theme.success}>{'\u2713'} This lesson is marked as completed!</Text>
          </Box>
        )}
      </Box>

      {/* Footer */}
      <Box marginTop={1}>
        <Text color={theme.secondary}>
          {maxChecklistKey > 0
            ? `[1-${maxChecklistKey}] Toggle checklist  `
            : ''}
          [Enter] Mark done  [B] Back  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
