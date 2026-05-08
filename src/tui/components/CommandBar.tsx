import { Box, Text } from 'ink'
import TextInput from 'ink-text-input'
import { theme } from '../theme.js'

export interface CommandBarProps {
  value: string
  onChange: (value: string) => void
  onSubmit: (value: string) => void
  mode: 'navigation' | 'command' | 'process'
  lastCommand: string | null
}

function promptLabel(mode: CommandBarProps['mode']): string {
  if (mode === 'process') {
    return 'stdin>'
  }

  if (mode === 'command') {
    return 'eng>'
  }

  return 'hint>'
}

function helperText(mode: CommandBarProps['mode'], lastCommand: string | null): string {
  if (mode === 'process') {
    return 'Send input to the running command. Submit an empty line when the command expects Enter.'
  }

  if (mode === 'command') {
    return 'Type the same commands you use in the terminal, without leaving the TUI.'
  }

  if (lastCommand) {
    return `Last command: ${lastCommand}  Press ":" to run another command.`
  }

  return 'Press ":" to open the command line. Try: start, lesson present-simple, practice grammar, write.'
}

export function CommandBar({
  value,
  onChange,
  onSubmit,
  mode,
  lastCommand,
}: CommandBarProps) {
  const isActive = mode !== 'navigation'

  return (
    <Box
      flexDirection="column"
      marginTop={1}
      paddingX={1}
      borderStyle="round"
      borderColor={isActive ? theme.focus : theme.secondary}
    >
      <Text bold color={theme.focus}>
        Command Line
      </Text>
      <Box marginTop={1}>
        <Text color={theme.focus}>{promptLabel(mode)} </Text>
        {isActive ? (
          <TextInput value={value} onChange={onChange} onSubmit={onSubmit} />
        ) : (
          <Text color={theme.secondary}>{helperText(mode, lastCommand)}</Text>
        )}
      </Box>
      {isActive && (
        <Box marginTop={1}>
          <Text color={theme.secondary}>{helperText(mode, lastCommand)}</Text>
        </Box>
      )}
    </Box>
  )
}
