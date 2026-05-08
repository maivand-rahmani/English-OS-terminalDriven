import { Box, Text } from 'ink'
import { format } from 'date-fns'
import { theme } from '../theme.js'

interface ModeScreenProps {
  title: string
  description: string
  command: string
  footer: string
}

export function ModeScreen({ title, description, command, footer }: ModeScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor={theme.secondary}>
        <Text bold color={theme.focus}>
          {title}
        </Text>
        <Text>{description}</Text>
        <Text color={theme.focus}>Use {command} directly inside the TUI command line for the current command flow.</Text>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.secondary}>{footer}</Text>
      </Box>
    </Box>
  )
}
