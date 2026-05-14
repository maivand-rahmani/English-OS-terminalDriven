import React from 'react'
import { Box, Text } from 'ink'
import {
  Panel,
  EmptyState,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'

function SettingRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme()
  return (
    <Text>
      <Text bold>{label}:</Text>
      <Text color={theme.colors.text.secondary}> {value}</Text>
    </Text>
  )
}

export function ConfigScreen() {
  const { profile, dataDir, contentDir, config } = useAppData()
  const theme = useTheme()

  if (!profile) {
    return (
      <EmptyState
        title="Create a profile to configure settings"
        description="Run eng new to create your learner profile first."
        hint="Once a profile exists, configuration options become available."
      />
    )
  }

  if (!dataDir) {
    return (
      <EmptyState
        title="Configuration file not found"
        description="The configuration directory could not be located."
        hint="Check your ENGLISH_OS_DATA_DIR environment variable or re-run eng init."
      />
    )
  }

  const cfg = config as Record<string, any>
  const aiEnabled = cfg?.ai?.enabled ? 'Yes' : 'No'
  const aiModel = cfg?.ai?.model ?? 'Not configured'
  const dailyGoal = cfg?.dailyGoalMinutes ?? profile.dailyGoalMinutes

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* Header */}
      <Box flexDirection="column" marginBottom={1}>
        <Text bold>Configuration</Text>
      </Box>

      {/* Profile */}
      <Panel title="Profile">
        <Box flexDirection="column">
          <SettingRow label="Name" value={profile.displayName} />
          <SettingRow label="Native language" value={profile.nativeLanguage} />
          <SettingRow label="Target language" value={profile.targetLanguage} />
          <SettingRow label="Current level" value={profile.currentLevel} />
          <SettingRow label="Daily goal" value={`${dailyGoal} min`} />
        </Box>
      </Panel>

      {/* Settings */}
      <Panel title="Settings">
        <Box flexDirection="column">
          <SettingRow label="Daily goal" value={`${dailyGoal} min`} />
          <SettingRow label="Data directory" value={dataDir} />
          <SettingRow label="Content directory" value={contentDir} />
          <SettingRow label="AI enabled" value={aiEnabled} />
          <SettingRow label="AI model" value={aiModel} />
        </Box>
      </Panel>

      {/* Footer */}
      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [C] Config  [Enter] Edit  [Esc] Back
        </Text>
      </Box>
    </Box>
  )
}
