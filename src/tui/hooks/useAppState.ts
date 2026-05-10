import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import type { Lesson } from '../../core/content/schemas.js'
import { loadLessonsByTrack } from '../../core/content/packs.js'
import type { Mistake, Progress, StudySession } from '../../core/schemas/progress.js'
import { MistakeSchema, StudySessionSchema } from '../../core/schemas/progress.js'
import type { Profile } from '../../core/schemas/profile.js'
import { ProfileSchema } from '../../core/schemas/profile.js'
import { ProgressSchema } from '../../core/schemas/progress.js'
import { defaultProfile, defaultProgress } from '../../core/storage/defaults.js'
import { readJSON, writeJSON } from '../../core/storage/jsonStore.js'
import {
  createProcessCommandRunner,
  parseCommandInput,
  type CommandRunner,
  type RunningCommand,
} from '../commandRunner.js'

export type Screen =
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

export type CommandMode = 'navigation' | 'command' | 'process'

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

export interface UseAppStateOptions {
  dataDir: string
  contentDir: string
  initialProfile: Profile | null
  initialProgress: Progress | null
  initialSessions: StudySession[]
  commandRunner?: CommandRunner
}

export interface UseAppStateResult {
  screen: Screen
  setScreen: (screen: Screen) => void
  currentProfile: Profile | null
  currentProgress: Progress | null
  currentSessions: StudySession[]
  isCreatingProfile: boolean
  lessons: Lesson[]
  selectedLesson: Lesson | null
  setSelectedLesson: (lesson: Lesson | null) => void
  mistakes: Mistake[]
  commandMode: CommandMode
  setCommandMode: (mode: CommandMode) => void
  commandInput: string
  setCommandInput: (input: string) => void
  commandOutput: string
  lastCommand: string | null
  runningCommand: RunningCommand | null
  runningCommandLabel: string | null
  refreshState: () => Promise<void>
  createProfileAndStartPlan: () => Promise<void>
  openCommandBar: (prefill?: string) => void
  handleCommandSubmit: (value: string) => void
}

export function useAppState({
  dataDir,
  contentDir,
  initialProfile,
  initialProgress,
  initialSessions,
  commandRunner = createProcessCommandRunner(),
}: UseAppStateOptions): UseAppStateResult {
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [currentProfile, setCurrentProfile] = useState(initialProfile)
  const [currentProgress, setCurrentProgress] = useState(initialProgress)
  const [currentSessions, setCurrentSessions] = useState(initialSessions)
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

  return {
    screen,
    setScreen,
    currentProfile,
    currentProgress,
    currentSessions,
    isCreatingProfile,
    lessons,
    selectedLesson,
    setSelectedLesson,
    mistakes,
    commandMode,
    setCommandMode,
    commandInput,
    setCommandInput,
    commandOutput,
    lastCommand,
    runningCommand,
    runningCommandLabel,
    refreshState,
    createProfileAndStartPlan,
    openCommandBar,
    handleCommandSubmit,
  }
}
