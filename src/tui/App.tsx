import { useInput, useApp } from 'ink'
import type { Profile } from '../core/schemas/profile.js'
import type { Progress, StudySession } from '../core/schemas/progress.js'
import { DashboardScreen } from './screens/DashboardScreen.js'

export interface TuiAppProps {
  profile: Profile | null
  progress: Progress | null
  sessions: StudySession[]
}

export function TuiApp({ profile, progress, sessions }: TuiAppProps) {
  const { exit } = useApp()

  useInput((input) => {
    if (input === 'q') {
      exit()
    }
  })

  return (
    <DashboardScreen
      profile={profile}
      progress={progress}
      sessions={sessions}
    />
  )
}
