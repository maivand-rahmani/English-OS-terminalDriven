import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { useEffect, useState } from 'react'
import { useApp, useInput } from 'ink'
import { z } from 'zod'
import type { Lesson } from '../core/content/schemas.js'
import { loadLessonsByTrack } from '../core/content/packs.js'
import type { Mistake, Progress, StudySession } from '../core/schemas/progress.js'
import { MistakeSchema, StudySessionSchema } from '../core/schemas/progress.js'
import type { Profile } from '../core/schemas/profile.js'
import { ProfileSchema } from '../core/schemas/profile.js'
import { ProgressSchema } from '../core/schemas/progress.js'
import { defaultProfile, defaultProgress } from '../core/storage/defaults.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { CommandBar } from './components/CommandBar.js'
import {
  createProcessCommandRunner,
  parseCommandInput,
  type CommandRunner,
  type RunningCommand,
} from './commandRunner.js'
import { DashboardScreen } from './screens/DashboardScreen.js'
import { ConfigScreen } from './screens/ConfigScreen.js'
import { LessonDetailScreen } from './screens/LessonDetailScreen.js'
import { LessonsScreen } from './screens/LessonsScreen.js'
import { LogScreen } from './screens/LogScreen.js'
import { PlanScreen } from './screens/PlanScreen.js'
import { ReviewScreen } from './screens/ReviewScreen.js'
import { SpeakScreen } from './screens/SpeakScreen.js'
import { StatsScreen } from './screens/StatsScreen.js'
import { TerminalScreen } from './screens/TerminalScreen.js'
import { WriteScreen } from './screens/WriteScreen.js'

export interface TuiAppProps {
  profile: Profile | null
  progress: Progress | null
  sessions: StudySession[]
  dataDir: string
  contentDir: string
  commandRunner?: CommandRunner
}

type Screen =
  | 'dashboard'
  | 'plan'
  | 'lessons'
  | 'speak'
  | 'write'
  | 'lessonDetail'
  | 'stats'
  | 'review'
  | 'log'
  | 'config'
  | 'terminal'

type CommandMode = 'navigation' | 'command' | 'process'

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
  commandRunner = createProcessCommandRunner(),
}: TuiAppProps) {
  const { exit } = useApp()
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [currentProfile, setCurrentProfile] = useState(profile)
  const [currentProgress, setCurrentProgress] = useState(progress)
  const [currentSessions, setCurrentSessions] = useState(sessions)
  const [isCreatingProfile, setIsCreatingProfile] = useState(false)
  const [lessons] = useState(() => loadLessons(contentDir))
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [mistakes, setMistakes] = useState<Mistake[]>([])
  const [commandMode, setCommandMode] = useState<CommandMode>('navigation')
  const [commandInput, setCommandInput] = useState('')
  const [commandOutput, setCommandOutput] = useState('')
  const [lastCommand, setLastCommand] = useState<string | null>(null)
  const [runningCommand, setRunningCommand] = useState<RunningCommand | null>(null)
  const [runningCommandLabel, setRunningCommandLabel] = useState<string | null>(null)

  async function refreshState() {
    try {
      const profilePath = join(dataDir, 'profile.json')
      if (existsSync(profilePath)) {
        const nextProfile = await readJSON(
          profilePath,
          ProfileSchema,
          defaultProfile('Learner'),
        )
        setCurrentProfile(nextProfile)
      } else {
        setCurrentProfile(null)
      }
    } catch {
      setCurrentProfile(null)
    }

    try {
      const progressPath = join(dataDir, 'progress.json')
      if (existsSync(progressPath)) {
        const nextProgress = await readJSON(
          progressPath,
          ProgressSchema,
          defaultProgress(),
        )
        setCurrentProgress(nextProgress)
      } else {
        setCurrentProgress(null)
      }
    } catch {
      setCurrentProgress(null)
    }

    try {
      const nextSessions = await readJSON(
        join(dataDir, 'sessions.json'),
        z.array(StudySessionSchema),
        [],
      )
      setCurrentSessions(nextSessions)
    } catch {
      setCurrentSessions([])
    }

    try {
      const nextMistakes = await readJSON(
        join(dataDir, 'mistakes.json'),
        z.array(MistakeSchema),
        [],
      )
      setMistakes(nextMistakes)
    } catch {
      setMistakes([])
    }
  }

  useEffect(() => {
    let cancelled = false

    async function loadMistakes() {
      try {
        const data = await readJSON(
          join(dataDir, 'mistakes.json'),
          z.array(MistakeSchema),
          [],
        )
        if (!cancelled) {
          setMistakes(data)
        }
      } catch {
        if (!cancelled) {
          setMistakes([])
        }
      }
    }

    void loadMistakes()

    return () => {
      cancelled = true
    }
  }, [dataDir])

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

  function openCommandBar(prefill = '') {
    setCommandInput(prefill)
    setCommandMode('command')
  }

  function handleCommandSubmit(value: string) {
    if (commandMode === 'process') {
      runningCommand?.sendInput(`${value}\n`)
      setCommandInput('')
      return
    }

    const trimmed = value.trim()
    const args = parseCommandInput(trimmed)

    if (args.length === 0) {
      setCommandMode('navigation')
      setCommandInput('')
      return
    }

    setScreen('terminal')
    setCommandOutput((current) => {
      const prefix = current.trim().length > 0 ? `${current.trimEnd()}\n\n` : ''
      return `${prefix}$ ${trimmed}\n`
    })
    setLastCommand(trimmed)
    setRunningCommandLabel(trimmed)
    setCommandInput('')
    setCommandMode('process')

    const handle = commandRunner({
      args,
      dataDir,
      onOutput(chunk) {
        setCommandOutput((current) => current + chunk)
      },
      onExit(code) {
        setRunningCommand(null)
        setRunningCommandLabel(null)
        setCommandMode('navigation')
        setCommandOutput((current) => {
          const suffix = current.endsWith('\n') ? '' : '\n'
          return `${current}${suffix}[exit ${code ?? 0}]\n`
        })
        void refreshState()
      },
    })

    setRunningCommand(handle)
  }

  useInput((input, key) => {
    if (commandMode === 'process') {
      if (key.escape) {
        runningCommand?.kill()
      }
      return
    }

    if (commandMode === 'command') {
      if (key.escape) {
        setCommandMode('navigation')
        setCommandInput('')
      }
      return
    }

    if (screen === 'lessonDetail') {
      return
    }

    const lowerInput = input.toLowerCase()

    if (input === ':') {
      openCommandBar()
      return
    }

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
      if (screen === 'dashboard' || screen === 'plan') {
        handleCommandSubmit('start')
        return
      }

      if (screen === 'speak') {
        handleCommandSubmit('speak')
        return
      }

      if (screen === 'write') {
        handleCommandSubmit('write')
        return
      }

      if (screen === 'stats') {
        handleCommandSubmit('stats')
        return
      }

      if (screen === 'review') {
        handleCommandSubmit('review --interactive')
        return
      }

      if (screen === 'config') {
        handleCommandSubmit('config')
        return
      }

      if (screen === 'log') {
        openCommandBar('log --minutes ')
        return
      }

      if (screen === 'terminal') {
        openCommandBar()
        return
      }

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
      return
    }

    if (lowerInput === 't') {
      setScreen('stats')
      return
    }

    if (lowerInput === 'r') {
      setScreen('review')
      return
    }

    if (lowerInput === 'c') {
      setScreen('config')
      return
    }

    if (lowerInput === 'g') {
      setScreen('log')
      return
    }

    if (lowerInput === 'x') {
      setScreen('terminal')
    }
  })

  const commandBar = (
    <CommandBar
      value={commandInput}
      onChange={setCommandInput}
      onSubmit={handleCommandSubmit}
      mode={commandMode}
      lastCommand={lastCommand}
    />
  )

  if (screen === 'plan' && currentProfile && currentProgress) {
    return (
      <>
        <PlanScreen profile={currentProfile} progress={currentProgress} />
        {commandBar}
      </>
    )
  }

  if (screen === 'lessons' && currentProfile && currentProgress) {
    return (
      <>
        <LessonsScreen
          lessons={lessons}
          onSelectLesson={(lesson) => {
            setSelectedLesson(lesson)
            setScreen('lessonDetail')
          }}
        />
        {commandBar}
      </>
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
      <>
        <SpeakScreen dataDir={dataDir} progress={currentProgress} />
        {commandBar}
      </>
    )
  }

  if (screen === 'write' && currentProfile && currentProgress) {
    return (
      <>
        <WriteScreen dataDir={dataDir} progress={currentProgress} />
        {commandBar}
      </>
    )
  }

  if (screen === 'stats' && currentProfile && currentProgress) {
    return (
      <>
        <StatsScreen progress={currentProgress} sessions={currentSessions} dataDir={dataDir} />
        {commandBar}
      </>
    )
  }

  if (screen === 'review' && currentProfile && currentProgress) {
    return (
      <>
        <ReviewScreen
          progress={currentProgress}
          mistakes={mistakes}
          sessions={currentSessions}
          dataDir={dataDir}
          onStartReview={() => {
            handleCommandSubmit('review --interactive')
          }}
        />
        {commandBar}
      </>
    )
  }

  if (screen === 'log') {
    return (
      <>
        <LogScreen dataDir={dataDir} sessions={currentSessions} />
        {commandBar}
      </>
    )
  }

  if (screen === 'config') {
    return (
      <>
        <ConfigScreen dataDir={dataDir} />
        {commandBar}
      </>
    )
  }

  if (screen === 'terminal') {
    return (
      <>
        <TerminalScreen
          output={commandOutput}
          activeCommand={runningCommandLabel ?? lastCommand}
          isRunning={runningCommand !== null}
        />
        {commandBar}
      </>
    )
  }

  return (
    <>
      <DashboardScreen
        profile={currentProfile}
        progress={currentProgress}
        sessions={currentSessions}
        isCreatingProfile={isCreatingProfile}
        onboardingCommand="Press Enter to create your profile here, or type start in the TUI command line."
      />
      {commandBar}
    </>
  )
}
