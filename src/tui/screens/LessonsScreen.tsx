import { Box, Text, useInput } from 'ink'
import { format } from 'date-fns'
import type { Lesson } from '../../core/content/schemas.js'
import { theme } from '../theme.js'

interface LessonsScreenProps {
  lessons: Lesson[]
  onSelectLesson?: (lesson: Lesson) => void
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const MAX_VISIBLE_LESSONS = 8

export function LessonsScreen({ lessons, onSelectLesson }: LessonsScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')
  const visibleLessons = lessons.slice(0, MAX_VISIBLE_LESSONS)
  const hiddenCount = Math.max(lessons.length - visibleLessons.length, 0)

  useInput((input, _key) => {
    if (!onSelectLesson) return
    const digit = parseInt(input, 10)
    if (digit >= 1 && digit <= 9 && digit <= visibleLessons.length) {
      onSelectLesson(visibleLessons[digit - 1])
    }
  })

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor={theme.secondary}>
        <Text bold color={theme.focus}>
          Lessons
        </Text>

        {lessons.length === 0 ? (
          <>
            <Text>No lesson packs are installed yet.</Text>
            <Text color={theme.warning}>Type content import &lt;path&gt; here to add lessons.</Text>
          </>
        ) : (
          <>
            <Text>{lessons.length} lessons available.</Text>
            {visibleLessons.map((lesson, index) => (
              <Text key={lesson.id}>
                {index + 1}. {lesson.id}  {capitalize(lesson.track)}  {lesson.level}  {lesson.estimatedMinutes} min
              </Text>
            ))}
            {hiddenCount > 0 && (
              <Text dimColor>...and {hiddenCount} more.</Text>
            )}
            <Text color={theme.focus}>Press [1-9] to open a lesson</Text>
          </>
        )}
      </Box>

      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [1-9] Open lesson  [:] Command  [B] Dashboard  [Enter] Run start  [S] Speak  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
