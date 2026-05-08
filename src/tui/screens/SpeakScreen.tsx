import { useState, useEffect } from 'react'
import { Box, Text, useWindowSize } from 'ink'
import { format } from 'date-fns'
import { join } from 'node:path'
import { z } from 'zod'
import type { Progress } from '../../core/schemas/progress.js'
import { readJSON } from '../../core/storage/jsonStore.js'
import { theme } from '../theme.js'

const SpeakingFeedbackEntrySchema = z.object({
  type: z.literal('speaking'),
  feedback: z.object({
    fluency: z.number(),
    grammar: z.number(),
    vocabulary: z.number(),
    clarity: z.number(),
    strongPoint: z.string(),
    corrections: z.array(z.object({
      original: z.string(),
      corrected: z.string(),
      explanation: z.string(),
    })),
    mistakePatterns: z.array(z.string()).optional(),
    nextDrill: z.string().optional(),
  }),
  date: z.string(),
  sessionId: z.string(),
})

type FeedbackEntry = z.infer<typeof SpeakingFeedbackEntrySchema>

export interface SpeakScreenProps {
  dataDir: string
  progress: Progress | null
}

function averageScore(entry: FeedbackEntry): number {
  const fb = entry.feedback
  return Math.round((fb.fluency + fb.grammar + fb.vocabulary + fb.clarity) / 4)
}

export function SpeakScreen({ dataDir }: SpeakScreenProps) {
  const { columns } = useWindowSize()
  const isWide = columns >= 80
  const todayStr = format(new Date(), 'EEE, MMM d')

  const [feedbackEntries, setFeedbackEntries] = useState<FeedbackEntry[] | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const feedbackPath = join(dataDir, 'ai-feedback.json')
        const raw = await readJSON(feedbackPath, z.array(z.any()), [])
        const parsed = z.array(SpeakingFeedbackEntrySchema).safeParse(raw)
        if (!cancelled && parsed.success) {
          const speaking = parsed.data
            .filter((e) => e.type === 'speaking')
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 3)
          setFeedbackEntries(speaking)
        } else if (!cancelled) {
          setFeedbackEntries([])
        }
      } catch {
        if (!cancelled) setFeedbackEntries([])
      }
    }
    load()
    return () => { cancelled = true }
  }, [dataDir])

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      <Box
        flexDirection={isWide ? 'row' : 'column'}
        gap={2}
        marginTop={1}
        marginBottom={1}
      >
        <Box
          flexDirection="column"
          paddingX={1}
          borderStyle="round"
          borderColor={theme.secondary}
          flexGrow={1}
        >
          <Text bold color={theme.focus}>
            Speaking Mode
          </Text>

          <Box marginTop={1}>
            <Text>Practice your speaking with timed prompts and AI feedback.</Text>
          </Box>

          <Box marginTop={1} flexDirection="column">
            <Text bold>How it works</Text>
            <Text>1. A speaking prompt appears in your terminal</Text>
            <Text>2. You speak for the target time (default 2 min)</Text>
            <Text>3. Paste your transcript when prompted</Text>
            <Text>4. AI reviews your grammar, fluency, vocabulary, and clarity</Text>
          </Box>
        </Box>

        <Box
          flexDirection="column"
          paddingX={1}
          borderStyle="round"
          borderColor={theme.secondary}
          flexGrow={1}
        >
          <Text bold color={theme.focus}>
            Recent Feedback
          </Text>

          {feedbackEntries === null ? (
            <Box marginTop={1}>
              <Text dimColor>Loading...</Text>
            </Box>
          ) : feedbackEntries.length === 0 ? (
            <Box marginTop={1} flexDirection="column">
              <Text color={theme.secondary}>No speaking sessions yet.</Text>
              <Text color={theme.secondary}>Run the real speaking command here with Enter or ":".</Text>
            </Box>
          ) : (
            <Box marginTop={1} flexDirection="column" gap={1}>
              {feedbackEntries.map((entry, i) => {
                const score = averageScore(entry)
                const topCorrection = entry.feedback.corrections[0]
                const entryDate = format(new Date(entry.date), 'MMM d')
                return (
                  <Box key={entry.sessionId || i} flexDirection="column">
                    <Box gap={1}>
                      <Text color={theme.focus}>■</Text>
                      <Text bold>
                        Session {entryDate}
                      </Text>
                      <Text color={score >= 70 ? 'green' : score >= 50 ? 'yellow' : 'red'}>
                        Score {score}
                      </Text>
                    </Box>
                    <Text dimColor>
                      Fluency {entry.feedback.fluency}  Grammar {entry.feedback.grammar}  Vocab{' '}
                      {entry.feedback.vocabulary}  Clarity {entry.feedback.clarity}
                    </Text>
                    <Text>
                      {entry.feedback.strongPoint}
                    </Text>
                    {topCorrection && (
                      <Text color={theme.secondary}>
                        "{topCorrection.original}" → "{topCorrection.corrected}"
                      </Text>
                    )}
                  </Box>
                )
              })}
            </Box>
          )}
        </Box>
      </Box>

      <Box marginBottom={1}>
        <Text color={theme.focus}>
          Press Enter to run: speak
        </Text>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Run speak  [:] Command  [B] Dashboard  [L] Lessons  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
