import { Box, Text } from 'ink'
import { format } from 'date-fns'
import type { StudySession } from '../../core/schemas/progress.js'
import { theme } from '../theme.js'

export interface LogScreenProps {
  dataDir: string
  sessions: StudySession[]
}

export function LogScreen({ sessions }: LogScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')
  const recent = sessions.slice(-5).reverse()

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* --- Header --- */}
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      {/* --- Content panel --- */}
      <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor={theme.secondary}>
        <Text bold color={theme.focus}>
          Study Log
        </Text>
        <Text>Record your study sessions to track progress.</Text>

        {/* Recent sessions */}
        <Box flexDirection="column" marginTop={1}>
          <Text bold color={theme.focus}>
            Recent sessions
          </Text>
          {recent.length === 0 && (
            <Text color={theme.secondary}>No sessions logged yet.</Text>
          )}
          {recent.map((s) => (
            <Box key={s.id} gap={2}>
              <Text>{format(new Date(s.date), 'MMM d')}</Text>
              <Text>{s.durationMinutes} min</Text>
              <Text>{s.tracks.join(', ')}</Text>
              <Text color={s.outputDone ? 'green' : 'red'}>
                {s.outputDone ? '\u2713' : '\u2717'}
              </Text>
            </Box>
          ))}
        </Box>

        {/* Instructions */}
        <Box flexDirection="column" marginTop={1}>
          <Text color={theme.focus}>
            Press Enter to prepare a log command, or type one directly with ":"
          </Text>
          <Box flexDirection="column" marginTop={1}>
            <Text dimColor>What can be logged:</Text>
            <Text dimColor>  --duration &lt;minutes&gt;</Text>
            <Text dimColor>  --tracks &lt;grammar,vocabulary,listening,speaking,writing&gt;</Text>
            <Text dimColor>  --lessons &lt;id1,id2,...&gt;</Text>
            <Text dimColor>  --speaking &lt;minutes&gt;</Text>
            <Text dimColor>  --writing &lt;words&gt;</Text>
            <Text dimColor>  --notes &lt;text&gt;</Text>
          </Box>
        </Box>
      </Box>

      {/* --- Footer --- */}
      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Start log command  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
