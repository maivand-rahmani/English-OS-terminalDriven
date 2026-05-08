import { Box, Text } from 'ink'
import { format } from 'date-fns'
import { theme } from '../theme.js'

export interface TerminalScreenProps {
  output: string
  activeCommand: string | null
  isRunning: boolean
}

export function TerminalScreen({
  output,
  activeCommand,
  isRunning,
}: TerminalScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')
  const lines = output.trim().length > 0
    ? output.trimEnd().split('\n').slice(-28)
    : []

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
          Terminal
        </Text>
        <Text>
          Status:{' '}
          <Text color={isRunning ? theme.warning : theme.success}>
            {isRunning ? 'running' : 'idle'}
          </Text>
          {activeCommand && (
            <>
              {' '}| Command: <Text color={theme.focus}>{activeCommand}</Text>
            </>
          )}
        </Text>

        <Box flexDirection="column" marginTop={1}>
          {lines.length === 0 ? (
            <>
              <Text>No command output yet.</Text>
              <Text color={theme.secondary}>
                Press ":" and type a command like start, review --interactive, or write.
              </Text>
            </>
          ) : (
            lines.map((line, index) => (
              <Text key={`${index}-${line}`}>{line || ' '}</Text>
            ))
          )}
        </Box>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [T] Stats  [R] Review  [C] Config  [G] Log  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
