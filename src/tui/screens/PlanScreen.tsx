import { Box, Text } from 'ink'
import { format } from 'date-fns'
import type { Profile } from '../../core/schemas/profile.js'
import type { Progress } from '../../core/schemas/progress.js'
import { findWeakestSkill } from '../../core/progress/weakSpots.js'
import { theme } from '../theme.js'

interface PlanScreenProps {
  profile: Profile
  progress: Progress
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function PlanScreen({ profile, progress }: PlanScreenProps) {
  const todayStr = format(new Date(), 'EEE, MMM d')
  const weakest = findWeakestSkill(progress.skillScores)
  const weakestTrack = capitalize(weakest.skill)

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box justifyContent="space-between">
        <Text bold>English OS 2.0</Text>
        <Text color={theme.secondary}>{todayStr}</Text>
      </Box>

      <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor={theme.secondary}>
        <Text bold color={theme.focus}>
          Today's Plan
        </Text>
        <Text>Daily goal: {profile.dailyGoalMinutes} min</Text>
        <Text>1. Practice your weakest skill: {weakestTrack}</Text>
        <Text color={theme.focus}>   practice {weakest.skill}</Text>
        <Text>2. Study a lesson</Text>
        <Text color={theme.focus}>   Press L to browse lessons, then run lesson &lt;lesson-id&gt;</Text>
        <Text>3. Produce output</Text>
        <Text color={theme.focus}>   Press S then Enter for speak, or W then Enter for write</Text>
        <Text>4. Log your session</Text>
        <Text color={theme.focus}>   log --minutes 30 --tracks speaking</Text>
        <Text color={theme.secondary}>Press Enter to run start again or use ":" for any exact command.</Text>
      </Box>

      <Box marginTop={1}>
        <Text color={theme.secondary}>
          [Enter] Run start  [:] Command  [B] Dashboard  [L] Lessons  [S] Speak  [W] Write  [Q] Quit
        </Text>
      </Box>
    </Box>
  )
}
