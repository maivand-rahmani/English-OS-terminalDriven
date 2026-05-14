import React from 'react'
import { Box, Text } from 'ink'
import {
  ProcessOutputPanel,
  useTheme,
} from '@maivandrahmani/englishos-tui-framework'
import { useAppData } from '../context/index.js'

export function TerminalScreen() {
  const {
    terminalOutput = [],
    terminalStatus = 'idle',
    activeCommand = null,
    terminalExitCode = null,
  } = useAppData()
  const theme = useTheme()

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="column" marginBottom={1}>
        <Text bold>Terminal</Text>
      </Box>

      <ProcessOutputPanel
        output={terminalOutput}
        status={terminalStatus}
        activeCommand={activeCommand}
        exitCode={terminalExitCode}
        maxVisibleLines={200}
      />

      <Box marginTop={1}>
        <Text color={theme.colors.text.secondary}>
          [:] Command  [Esc] Back  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
