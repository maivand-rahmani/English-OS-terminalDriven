import { Box, Text } from 'ink'
import { format } from 'date-fns'
import { useEffect, useState } from 'react'
import { join } from 'node:path'
import type { Config } from '../../core/schemas/config.js'
import { ConfigSchema } from '../../core/schemas/config.js'
import { readJSON } from '../../core/storage/jsonStore.js'
import { defaultConfig } from '../../core/storage/defaults.js'
import { theme } from '../theme.js'

export interface ConfigScreenProps {
  dataDir: string
}

export function ConfigScreen({ dataDir }: ConfigScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')
  const [config, setConfig] = useState<Config | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await readJSON(
          join(dataDir, 'config.json'),
          ConfigSchema,
          defaultConfig(),
        )
        if (!cancelled) {
          setConfig(data)
        }
      } catch {
        if (!cancelled) {
          setLoadError('Failed to load config file')
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [dataDir])

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* --- Header --- */}
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      {/* --- Config panel --- */}
      <Box
        flexDirection="column"
        marginTop={1}
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
      >
        <Text bold color={theme.focus}>
          Configuration
        </Text>

        {loadError ? (
          <Text color={theme.error}>{loadError}</Text>
        ) : !config ? (
          <Text dimColor>Loading config...</Text>
        ) : (
          <>
            <Box flexDirection="column" marginTop={1}>
              <Text>
                <Text bold>Daily goal: </Text>
                <Text>{config.dailyGoalMinutes} min</Text>
              </Text>
              <Text>
                <Text bold>UI language: </Text>
                <Text>{config.uiLanguage}</Text>
              </Text>
              <Text>
                <Text bold>AI enabled: </Text>
                <Text color={config.ai.enabled ? theme.success : theme.error}>
                  {config.ai.enabled ? 'yes' : 'no'}
                </Text>
              </Text>
              <Text>
                <Text bold>AI base URL: </Text>
                <Text>{config.ai.baseUrl}</Text>
              </Text>
              <Text>
                <Text bold>AI model: </Text>
                <Text>{config.ai.model}</Text>
              </Text>
              <Text>
                <Text bold>Data directory: </Text>
                <Text>{config.dataDir}</Text>
              </Text>
            </Box>

            <Box marginTop={1}>
              <Text color={theme.focus}>
                Type config --daily-goal-minutes 90 or config --ui-language en here to change settings
              </Text>
            </Box>
          </>
        )}
      </Box>

      {/* --- What can be configured --- */}
      <Box
        flexDirection="column"
        marginTop={1}
        paddingX={1}
        borderStyle="round"
        borderColor={theme.secondary}
      >
        <Text bold color={theme.focus}>
          What can be configured
        </Text>
        <Box flexDirection="column" marginTop={1}>
          <Text>
            <Text bold>dailyGoalMinutes</Text> — target study time per day
            (10–480 min)
          </Text>
          <Text>
            <Text bold>uiLanguage</Text> — interface language: en, ru, or
            en-ru-hints
          </Text>
          <Text>
            <Text bold>ai.enabled</Text> — toggle AI-powered features on/off
          </Text>
          <Text>
            <Text bold>ai.baseUrl</Text> — OpenRouter-compatible API endpoint
          </Text>
          <Text>
            <Text bold>ai.model</Text> — AI model identifier sent to the API
          </Text>
          <Text>
            <Text bold>dataDir</Text> — where your data and progress are stored
          </Text>
        </Box>

        <Box marginTop={1}>
          <Text color={theme.focus}>
            Press Enter to run config, or use ":" for an exact config command
          </Text>
        </Box>
      </Box>

      {/* --- Footer --- */}
      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Run config  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
