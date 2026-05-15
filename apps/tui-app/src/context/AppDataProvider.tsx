import React, { createContext, useContext, useState } from 'react'
import type { ReactNode, Dispatch, SetStateAction } from 'react'
import type { OutputLine, SessionStatus } from 'runeframe'
import type {
  Profile, Progress, StudySession, Mistake,
  DailyPlan, WeeklyStats, MistakePattern,
  ContentPackInfo,
  AvailableContentPackInfo,
} from '../types.js'

export interface AppDataFields {
  profile: Profile | null
  progress: Progress | null
  sessions: StudySession[]
  mistakes: Mistake[]
  plan: DailyPlan | null
  lessons: any[]
  config: Record<string, unknown>
  aiFeedback: unknown[]
  weeklyStats: WeeklyStats
  mistakePatterns: MistakePattern[]
  packs?: ContentPackInfo[]
  availablePacks?: AvailableContentPackInfo[]
  dataDir: string
  contentDir: string
  terminalOutput?: OutputLine[]
  terminalStatus?: SessionStatus
  activeCommand?: string | null
  terminalExitCode?: number | null
  refreshAppData?: () => Promise<void>
}

export interface AppData extends AppDataFields {
  selectedLessonId: string | null
  setSelectedLessonId: Dispatch<SetStateAction<string | null>>
}

const AppDataContext = createContext<AppData | null>(null)

export interface AppDataProviderProps extends AppDataFields {
  children: ReactNode
}

export function AppDataProvider({ children, ...fields }: AppDataProviderProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)

  const value: AppData = {
    packs: [],
    availablePacks: [],
    ...fields,
    selectedLessonId,
    setSelectedLessonId,
  }

  return (
    <AppDataContext.Provider value={value}>
      {children}
    </AppDataContext.Provider>
  )
}

export function useAppData(): AppData {
  const ctx = useContext(AppDataContext)
  if (!ctx) {
    throw new Error('useAppData must be used within an AppDataProvider')
  }
  return ctx
}
