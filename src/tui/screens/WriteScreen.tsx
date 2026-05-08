import React, { useState } from 'react'
import { Box, Text } from 'ink'
import { format } from 'date-fns'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Progress } from '../../core/schemas/progress.js'
import { theme } from '../theme.js'

interface WritingFeedbackEntry {
  date: string
  prompt: string
  text: string
  feedback: {
    correctedVersion: string
    mainIssues: string[]
    vocabularyUpgrades?: string[]
    cefrEstimate?: string
    nextTask?: string
  }
}

interface WriteScreenProps {
  dataDir: string
  progress: Progress | null
}

function isWritingEntry(entry: any): entry is WritingFeedbackEntry {
  return (
    entry &&
    entry.feedback &&
    typeof entry.feedback.correctedVersion === 'string' &&
    typeof entry.date === 'string' &&
    typeof entry.prompt === 'string'
  )
}

export function WriteScreen({ dataDir, progress: _progress }: WriteScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')

  const [writingFeedback] = useState<WritingFeedbackEntry[]>(() => {
    const path = join(dataDir, 'ai-feedback.json')
    if (!existsSync(path)) return []
    try {
      const raw = readFileSync(path, 'utf-8')
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed
        .filter(isWritingEntry)
        .slice(-3)
        .reverse()
    } catch {
      return []
    }
  })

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
        <Text bold color={theme.focus}>
          Writing Mode
        </Text>
        <Text>
          Practice writing with real-world prompts and AI corrections.
        </Text>

        <Box flexDirection="column" marginTop={1}>
          <Text bold>How it works</Text>
          <Text>1. Press Enter here to launch the real write command</Text>
          <Text>2. Write your response — type freely, multi-line</Text>
          <Text>3. Submit with an empty line — AI reviews your writing</Text>
          <Text>
            4. Review corrections, vocabulary upgrades, and your CEFR estimate
          </Text>
        </Box>

        <Box flexDirection="column" marginTop={1}>
          <Text bold color={theme.focus}>
            Recent writing feedback
          </Text>

          {writingFeedback.length === 0 ? (
            <Text color={theme.secondary}>
              No writing sessions yet. Run the real write command here with Enter or ":".
            </Text>
          ) : (
            writingFeedback.map((entry, i) => (
              <Box key={i} flexDirection="column" marginTop={1}>
                <Text dimColor>
                  {format(new Date(entry.date), 'MMM d')} —{' '}
                  {entry.prompt.length > 60
                    ? entry.prompt.slice(0, 60).trimEnd() + '…'
                    : entry.prompt}
                </Text>

                {entry.feedback.correctedVersion && (
                  <Box flexDirection="column" marginTop={0}>
                    <Text color={theme.success}>
                      Corrected:{' '}
                      {entry.feedback.correctedVersion.length > 120
                        ? entry.feedback.correctedVersion
                            .slice(0, 120)
                            .trimEnd() + '…'
                        : entry.feedback.correctedVersion}
                    </Text>
                  </Box>
                )}

                {entry.feedback.mainIssues &&
                  entry.feedback.mainIssues.length > 0 && (
                    <Text color={theme.warning}>
                      Issues:{' '}
                      {entry.feedback.mainIssues.slice(0, 3).join('; ')}
                    </Text>
                  )}
              </Box>
            ))
          )}
        </Box>

        <Box marginTop={1}>
          <Text color={theme.focus}>
            Press Enter to run: write
          </Text>
        </Box>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Run write  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
