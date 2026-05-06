import { join } from 'node:path'
import { useState } from 'react'
import { useInput, useApp } from 'ink'
import type { Profile } from '../core/schemas/profile.js'
import type { Progress, StudySession } from '../core/schemas/progress.js'
import type { Lesson } from '../core/content/schemas.js'
import { loadLessonsByTrack } from '../core/content/packs.js'
import { writeJSON } from '../core/storage/jsonStore.js'
import { defaultProfile, defaultProgress } from '../core/storage/defaults.js'
import { ProfileSchema } from '../core/schemas/profile.js'
import { ProgressSchema } from '../core/schemas/progress.js'
import { DashboardScreen } from './screens/DashboardScreen.js'
import { LessonsScreen } from './screens/LessonsScreen.js'
import { ModeScreen } from './screens/ModeScreen.js'
import { PlanScreen } from './screens/PlanScreen.js'
import { LessonDetailScreen } from './screens/LessonDetailScreen.js'

export interface TuiAppProps {
  profile: Profile | null
  progress: Progress | null
  sessions: StudySession[]
  dataDir: string
  contentDir: string
}

type Screen = 'dashboard' | 'plan' | 'lessons' | 'speak' | 'write' | 'lessonDetail'

const LESSON_TRACKS = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const

function loadLessons(contentDir: string): Lesson[] {
  const seen = new Set<string>()

  return LESSON_TRACKS.flatMap((track) => loadLessonsByTrack(contentDir, track))
    .filter((lesson) => {
      if (seen.has(lesson.id)) {
        return false
      }

      seen.add(lesson.id)
      return true
    })
    .sort((a, b) =>
      a.track.localeCompare(b.track) ||
      a.level.localeCompare(b.level) ||
      a.title.localeCompare(b.title),
    )
}

export function TuiApp({
  profile,
  progress,
  sessions,
  dataDir,
  contentDir,
}: TuiAppProps) {
  const { exit } = useApp()
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [currentProfile, setCurrentProfile] = useState(profile)
  const [currentProgress, setCurrentProgress] = useState(progress)
  const [isCreatingProfile, setIsCreatingProfile] = useState(false)
  const [lessons] = useState(() => loadLessons(contentDir))
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)

  async function createProfileAndStartPlan() {
    if (isCreatingProfile) {
      return
    }

    setIsCreatingProfile(true)

    try {
      const nextProfile = defaultProfile('Learner')
      const nextProgress = defaultProgress()

      await writeJSON(join(dataDir, 'profile.json'), nextProfile, ProfileSchema)
      await writeJSON(join(dataDir, 'progress.json'), nextProgress, ProgressSchema)

      setCurrentProfile(nextProfile)
      setCurrentProgress(nextProgress)
      setScreen('plan')
    } finally {
      setIsCreatingProfile(false)
    }
  }

  useInput((input, key) => {
    // Don't handle keys that LessonDetailScreen manages itself
    if (screen === 'lessonDetail') return

    const lowerInput = input.toLowerCase()

    if (lowerInput === 'q') {
      exit()
      return
    }

    if (!currentProfile || !currentProgress) {
      if (key.return) {
        void createProfileAndStartPlan()
      }

      return
    }

    if (key.escape || lowerInput === 'b') {
      setScreen('dashboard')
      return
    }

    if (key.return) {
      setScreen('plan')
      return
    }

    if (lowerInput === 'l') {
      setScreen('lessons')
      return
    }

    if (lowerInput === 's') {
      setScreen('speak')
      return
    }

    if (lowerInput === 'w') {
      setScreen('write')
    }
  })

  if (screen === 'plan' && currentProfile && currentProgress) {
    return (
      <PlanScreen
        profile={currentProfile}
        progress={currentProgress}
      />
    )
  }

  if (screen === 'lessons' && currentProfile && currentProgress) {
    return (
      <LessonsScreen
        lessons={lessons}
        onSelectLesson={(lesson) => {
          setSelectedLesson(lesson)
          setScreen('lessonDetail')
        }}
      />
    )
  }

  if (screen === 'lessonDetail' && selectedLesson && currentProfile && currentProgress) {
    return (
      <LessonDetailScreen
        lesson={selectedLesson}
        progress={currentProgress}
        dataDir={dataDir}
        onBack={() => setScreen('lessons')}
        onExit={() => exit()}
      />
    )
  }

  if (screen === 'speak' && currentProfile && currentProgress) {
    return (
      <ModeScreen
        title="Speaking Mode"
        description="Speaking mode is not interactive in the TUI yet."
        command="eng speak"
        footer="[B] Dashboard  [Enter] Plan  [L] Lessons  [W] Write  [Q] Quit"
      />
    )
  }

  if (screen === 'write' && currentProfile && currentProgress) {
    return (
      <ModeScreen
        title="Writing Mode"
        description="Writing mode is not interactive in the TUI yet."
        command="eng write"
        footer="[B] Dashboard  [Enter] Plan  [L] Lessons  [S] Speak  [Q] Quit"
      />
    )
  }

  return (
    <DashboardScreen
      profile={currentProfile}
      progress={currentProgress}
      sessions={sessions}
      isCreatingProfile={isCreatingProfile}
      onboardingCommand="Run eng start from your terminal if you prefer setup outside the TUI."
    />
  )
}
