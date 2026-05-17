import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Box, Text, useApp } from 'ink'
import {
  AppShell,
  CommandBar,
  FrameworkProvider,
  Sidebar,
  ScreenProvider,
  ScreenRenderer,
  StatusBar,
  TopBar,
  useCommandSession,
  useFocusableRegion,
  useRegionContext,
  useScopedInputInScope,
  useNavigationActions,
  useNavigationState,
  HotkeyHintBar,
  detectCollisions,
  EventTracer,
  KeyboardDebugInspector,
  type Action,
  type CommandSessionAPI,
  type ProcessRunner,
  type ScreenRegistry,
  type SidebarItem,
  type CollisionWarning,
  ScopedActionRegistryProvider,
  useRegisterActions,
  useActiveActions,
  useShellSuspension,
} from 'runeframe'
import { createCliProcessRunner } from './commandRunner.js'
import { AppDataProvider } from './context/index.js'
import type { AppDataFields } from './context/AppDataProvider.js'
import type {
  AppConfig,
  AvailableContentPackInfo,
  ContentPackInfo,
  DailyPlan,
  Lesson,
  Mistake,
  MistakePattern,
  StudySession,
  WeeklyStats,
} from './types.js'

const TRACK_ORDER = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const
const LEVEL_ORDER = ['A2', 'B1', 'B2', 'C1', 'C2'] as const

const DEFAULT_CONFIG: AppConfig = {
  dailyGoalMinutes: 120,
  uiLanguage: 'en-ru-hints',
  ai: {
    enabled: true,
    baseUrl: 'https://opencode.ai/zen/go/v1',
    model: 'deepseek-v4-flash',
  },
  dataDir: '~/.english-os',
}

const CATEGORY_ORDER = ['main', 'learning', 'system']
const SECTION_TITLES = {
  main: 'Main',
  learning: 'Learning',
  system: 'System',
}

const SCREEN_ORDER_BY_CATEGORY = {
  main: ['dashboard', 'plan', 'stats', 'log', 'weak-spots', 'content-packs'],
  learning: ['lessons', 'review', 'speak', 'write', 'practice'],
  system: ['config', 'mode', 'terminal'],
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

type NavigableScreenId =
  | 'dashboard'
  | 'plan'
  | 'lessons'
  | 'stats'
  | 'review'
  | 'speak'
  | 'write'
  | 'config'
  | 'log'
  | 'mode'
  | 'terminal'
  | 'content-packs'
  | 'weak-spots'
  | 'practice'

export interface TuiAppProps extends AppDataFields {
  registry: ScreenRegistry
  defaultScreen?: string
  commandRunner?: ProcessRunner
}

function lessonSort(left: Lesson, right: Lesson): number {
  const trackDelta = TRACK_ORDER.indexOf(left.track) - TRACK_ORDER.indexOf(right.track)
  if (trackDelta !== 0) {
    return trackDelta
  }

  const levelDelta = LEVEL_ORDER.indexOf(left.level) - LEVEL_ORDER.indexOf(right.level)
  if (levelDelta !== 0) {
    return levelDelta
  }

  return left.title.localeCompare(right.title)
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, 'utf8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function loadTodayPlan(dataDir: string): Promise<DailyPlan | null> {
  const plan = await readJsonFile<DailyPlan | null>(join(dataDir, 'plan.json'), null)
  if (!plan || !Array.isArray(plan.tasks)) {
    return null
  }

  const today = new Date().toISOString().slice(0, 10)
  return plan.date === today ? plan : null
}

async function loadLessons(contentDir: string): Promise<Lesson[]> {
  if (!existsSync(contentDir)) {
    return []
  }

  const lessons = new Map<string, Lesson>()
  const packEntries = await readdir(contentDir, { withFileTypes: true }).catch(() => [])

  for (const packEntry of packEntries) {
    if (!packEntry.isDirectory()) {
      continue
    }

    const lessonsDir = join(contentDir, packEntry.name, 'lessons')
    if (!existsSync(lessonsDir)) {
      continue
    }

    const trackDirs = await readdir(lessonsDir, { withFileTypes: true }).catch(() => [])
    for (const trackDir of trackDirs) {
      if (!trackDir.isDirectory()) {
        continue
      }

      const trackPath = join(lessonsDir, trackDir.name)
      const lessonFiles = await readdir(trackPath, { withFileTypes: true }).catch(() => [])
      for (const lessonFile of lessonFiles) {
        if (!lessonFile.isFile() || !lessonFile.name.endsWith('.json')) {
          continue
        }

        const parsed = await readJsonFile<Lesson | null>(
          join(trackPath, lessonFile.name),
          null,
        )

        if (!parsed || typeof parsed.id !== 'string' || typeof parsed.title !== 'string') {
          continue
        }

        lessons.set(parsed.id, {
          ...parsed,
          packId: parsed.packId ?? packEntry.name,
        })
      }
    }
  }

  return [...lessons.values()].sort(lessonSort)
}

async function loadPacks(contentDir: string): Promise<ContentPackInfo[]> {
  if (!existsSync(contentDir)) {
    return []
  }

  const packEntries = await readdir(contentDir, { withFileTypes: true }).catch(() => [])
  const packs: ContentPackInfo[] = []

  for (const entry of packEntries) {
    if (!entry.isDirectory()) {
      continue
    }

    const manifestPath = join(contentDir, entry.name, 'manifest.json')
    try {
      const raw = await readFile(manifestPath, 'utf8')
      const manifest = JSON.parse(raw)
      packs.push({
        packId: manifest.id ?? entry.name,
        name: manifest.name ?? entry.name,
        version: manifest.version ?? '0.0.0',
        levels: manifest.levels ?? [],
        tracks: manifest.tracks ?? [],
        lessonCount: manifest.lessonCount ?? 0,
        description: manifest.description ?? '',
      })
    } catch {
      // skip packs with unreadable or invalid manifests
    }
  }

  packs.sort((a, b) => a.packId.localeCompare(b.packId))
  return packs
}

async function loadAvailablePacks(contentDir: string): Promise<AvailableContentPackInfo[]> {
  const candidates = [
    resolve(__dirname, '../../src/content'),
    resolve(__dirname, '../../../src/content'),
    resolve(__dirname, '../../../../english/src/content'),
  ]
  const bundledDir = candidates.find((candidate) => existsSync(candidate))
  if (!bundledDir) {
    return []
  }

  const installedPackIds = new Set((await loadPacks(contentDir)).map((pack) => pack.packId))
  const entries = await readdir(bundledDir, { withFileTypes: true }).catch(() => [])
  const available: AvailableContentPackInfo[] = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    try {
      const raw = await readFile(join(bundledDir, entry.name, 'manifest.json'), 'utf8')
      const manifest = JSON.parse(raw)
      if (typeof manifest.id !== 'string' || typeof manifest.name !== 'string') {
        continue
      }
      available.push({
        packId: manifest.id,
        name: manifest.name,
        version: manifest.version ?? '0.0.0',
        levels: manifest.levels ?? [],
        tracks: manifest.tracks ?? [],
        lessonCount: manifest.lessonCount ?? 0,
        description: manifest.description ?? '',
        installed: installedPackIds.has(manifest.id),
      })
    } catch {
      // skip invalid bundled manifest
    }
  }

  available.sort((a, b) => a.packId.localeCompare(b.packId))
  return available
}

function computeStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) {
    return 0
  }

  const studiedDays = new Set(
    sessions.map((session) => new Date(session.date).toISOString().slice(0, 10)),
  )
  const today = new Date()
  const todayKey = today.toISOString().slice(0, 10)

  if (!studiedDays.has(todayKey)) {
    return 0
  }

  let streak = 0
  const cursor = new Date(today)
  while (studiedDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return streak
}

function startOfWeekMonday(baseDate: Date): Date {
  const date = new Date(baseDate)
  const day = date.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + mondayOffset)
  date.setHours(0, 0, 0, 0)
  return date
}

function computeWeeklyStats(sessions: StudySession[]): WeeklyStats {
  const weekStart = startOfWeekMonday(new Date())
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 7)

  const weekSessions = sessions.filter((session) => {
    const date = new Date(session.date)
    return date >= weekStart && date < weekEnd
  })

  const outputDays = new Set(
    weekSessions
      .filter((session) => session.outputDone)
      .map((session) => new Date(session.date).toISOString().slice(0, 10)),
  )

  return {
    streak: computeStreak(sessions),
    weeklyMinutes: weekSessions.reduce((sum, session) => sum + session.durationMinutes, 0),
    outputDaysThisWeek: outputDays.size,
    weeklySpeakingMinutes: weekSessions.reduce(
      (sum, session) => sum + session.speakingMinutes,
      0,
    ),
    weeklyWritingWords: weekSessions.reduce(
      (sum, session) => sum + session.writingWords,
      0,
    ),
  }
}

function computeMistakePatterns(mistakes: Mistake[]): MistakePattern[] {
  const grouped = new Map<string, string[]>()

  for (const mistake of mistakes) {
    if (mistake.resolved) {
      continue
    }

    for (const tag of mistake.patternTags) {
      const examples = grouped.get(tag) ?? []
      examples.push(mistake.original)
      grouped.set(tag, examples)
    }
  }

  return [...grouped.entries()]
    .map(([pattern, examples]) => ({
      pattern,
      count: examples.length,
      examples: examples.slice(0, 3),
    }))
    .sort((left, right) => right.count - left.count || left.pattern.localeCompare(right.pattern))
}

function sidebarItemsFromRegistry(registry: ScreenRegistry): SidebarItem[] {
  return registry
    .getAll()
    .filter((screen) => screen.sidebar)
    .map((screen) => ({
      id: screen.id,
      label: screen.title,
      category: screen.category,
      description:
        screen.id === 'terminal'
          ? 'Run CLI commands'
          : screen.id === 'review'
            ? 'Practice mistakes'
            : screen.id === 'plan'
              ? "Today's tasks"
              : screen.id === 'content-packs'
                ? 'Installed content packs'
                : screen.id === 'weak-spots'
                  ? 'Skill weaknesses and patterns'
                  : screen.id === 'practice'
                    ? 'Practice routes and recommendations'
                    : undefined,
    }))
}

function AppContentRegion() {
  const { isActive } = useFocusableRegion('content')
  const { activeRegionId } = useRegionContext()

  return (
    <Box flexDirection="column">
      <ScreenRenderer />
      <Box marginTop={1} paddingX={1}>
        <Text dimColor>
          Focus: {activeRegionId ?? 'content'}  [Tab] Switch pane
          {isActive ? '  Content active' : ''}
        </Text>
      </Box>
    </Box>
  )
}

async function loadAppSnapshot(
  dataDir: string,
  contentDir: string,
): Promise<Pick<
  AppDataFields,
  | 'profile'
  | 'progress'
  | 'sessions'
  | 'mistakes'
  | 'plan'
  | 'config'
  | 'aiFeedback'
  | 'lessons'
  | 'weeklyStats'
  | 'mistakePatterns'
  | 'packs'
  | 'availablePacks'
>> {
  const profile = existsSync(join(dataDir, 'profile.json'))
    ? await readJsonFile<AppDataFields['profile']>(join(dataDir, 'profile.json'), null)
    : null

  const progress = existsSync(join(dataDir, 'progress.json'))
    ? await readJsonFile<AppDataFields['progress']>(join(dataDir, 'progress.json'), null)
    : null

  const sessions = await readJsonFile<StudySession[]>(join(dataDir, 'sessions.json'), [])
  const mistakes = await readJsonFile<Mistake[]>(join(dataDir, 'mistakes.json'), [])
  const plan = await loadTodayPlan(dataDir)
  const config = await readJsonFile<Record<string, unknown>>(
    join(dataDir, 'config.json'),
    DEFAULT_CONFIG as unknown as Record<string, unknown>,
  )
  const aiFeedback = await readJsonFile<unknown[]>(join(dataDir, 'ai-feedback.json'), [])
  const lessons = await loadLessons(contentDir)
  const packs = await loadPacks(contentDir)
  const availablePacks = await loadAvailablePacks(contentDir)

  return {
    profile,
    progress,
    sessions,
    mistakes,
    plan,
    config,
    aiFeedback,
    lessons,
    packs,
    availablePacks,
    weeklyStats: computeWeeklyStats(sessions),
    mistakePatterns: computeMistakePatterns(mistakes),
  }
}

function AppShellWithNav({
  commandSession,
  isOnboarded,
}: {
  commandSession: CommandSessionAPI
  isOnboarded: boolean
}) {
  const { exit } = useApp()
  const { currentScreen, currentScreenId, registry, canGoBack } = useNavigationState()
  const { push, pop, replace } = useNavigationActions()
  const { activeRegionId, setActiveRegion } = useRegionContext()

  const sidebarItems = useMemo(() => sidebarItemsFromRegistry(registry), [registry])

  const ensureTerminalVisible = useCallback(() => {
    if (currentScreenId !== 'terminal') {
      push('terminal')
    }
    setActiveRegion('content')
  }, [currentScreenId, push, setActiveRegion])

  const openCommandLine = useCallback((prefill = '') => {
    ensureTerminalVisible()
    commandSession.activate()
    if (prefill) {
      commandSession.setInput(prefill)
    }
  }, [commandSession, ensureTerminalVisible])

  const runCommand = useCallback((command: string) => {
    ensureTerminalVisible()
    commandSession.activate()
    commandSession.setInput(command)
    commandSession.submit()
  }, [commandSession, ensureTerminalVisible])

  const navigateTo = useCallback((screenId: NavigableScreenId) => {
    if (screenId !== currentScreenId) {
      replace(screenId)
    }
    setActiveRegion('content')
  }, [currentScreenId, replace, setActiveRegion])

  const handleBack = useCallback(() => {
    if (canGoBack) {
      pop()
      setActiveRegion('content')
    } else if (currentScreenId !== 'dashboard') {
      replace('dashboard')
      setActiveRegion('content')
    }
  }, [canGoBack, currentScreenId, pop, replace, setActiveRegion])

  const navActions = useMemo<Action[]>(() => [
    {
      id: 'cmd',
      label: 'Open command line',
      keys: [':'],
      handler: openCommandLine,
      scope: 'navigation',
      category: 'navigation',
      visible: commandSession.mode === 'navigation',
    },
    {
      id: 'quit',
      label: 'Quit',
      keys: ['q'],
      handler: () => exit(),
      scope: 'navigation',
      category: 'system',
    },
    {
      id: 'back',
      label: 'Back',
      keys: ['escape', 'b'],
      handler: handleBack,
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-dashboard',
      label: 'Dashboard',
      keys: ['d'],
      handler: () => navigateTo('dashboard'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-plan',
      label: 'Plan',
      keys: ['p'],
      handler: () => navigateTo('plan'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-lessons',
      label: 'Lessons',
      keys: ['l'],
      handler: () => navigateTo('lessons'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-stats',
      label: 'Stats',
      keys: ['t'],
      handler: () => navigateTo('stats'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-review',
      label: 'Review',
      keys: ['r'],
      handler: () => navigateTo('review'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-speak',
      label: 'Speak',
      keys: ['s'],
      handler: () => navigateTo('speak'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-write',
      label: 'Write',
      keys: ['w'],
      handler: () => navigateTo('write'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-config',
      label: 'Config',
      keys: ['c'],
      handler: () => navigateTo('config'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-log',
      label: 'Log',
      keys: ['g'],
      handler: () => navigateTo('log'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-weakspots',
      label: 'Weak Spots',
      keys: ['h'],
      handler: () => navigateTo('weak-spots'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-contentpacks',
      label: 'Content Packs',
      keys: ['k'],
      handler: () => navigateTo('content-packs'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-mode',
      label: 'Mode',
      keys: ['m'],
      handler: () => navigateTo('mode'),
      scope: 'navigation',
      category: 'navigation',
    },
    {
      id: 'nav-terminal',
      label: 'Terminal',
      keys: ['x'],
      handler: () => navigateTo('terminal'),
      scope: 'navigation',
      category: 'navigation',
    },
  ], [openCommandLine, exit, handleBack, navigateTo, commandSession.mode])
  useRegisterActions(navActions)

  useScopedInputInScope((event) => {
    const { key } = event

    if (!key.return) {
      return false
    }

    if (activeRegionId === 'sidebar') {
      return false
    }

    if (!isOnboarded) {
      runCommand('start')
      event.stopPropagation()
      return true
    }

    switch (currentScreenId) {
      case 'dashboard':
      case 'plan':
        runCommand('start')
        event.stopPropagation()
        return true
      case 'speak':
        runCommand('speak')
        event.stopPropagation()
        return true
      case 'write':
        runCommand('write')
        event.stopPropagation()
        return true
      case 'stats':
        runCommand('stats')
        event.stopPropagation()
        return true
      case 'review':
        runCommand('review --interactive')
        event.stopPropagation()
        return true
      case 'config':
        runCommand('config')
        event.stopPropagation()
        return true
      case 'log':
        openCommandLine('log --minutes ')
        event.stopPropagation()
        return true
      case 'terminal':
      case 'weak-spots':
        openCommandLine()
        event.stopPropagation()
        return true
      default:
        return false
    }
  }, 'navigation', {
    priority: 10,
    deps: [
      currentScreenId,
      isOnboarded,
      openCommandLine,
      activeRegionId,
      runCommand,
    ],
  })

  const activeActions = useActiveActions()
  const activeActionsRef = useRef(activeActions)
  activeActionsRef.current = activeActions
  const tracerRef = useRef<EventTracer | null>(null)
  if (tracerRef.current === null) {
    tracerRef.current = new EventTracer(200)
  }
  const tracer = tracerRef.current

  const allNavKeys = activeActions
    .filter((a: Action) => a.id.startsWith('nav-') && a.keys && a.keys.length > 0)
    .map((a: Action) => a.keys![0]!.toUpperCase())
    .join(' ')

  const sidebarFooterText = allNavKeys
    ? `Hotkeys: ${allNavKeys}`
    : 'Hotkeys: D P K L T R S W C G H M X'

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const actions = activeActionsRef.current
      const collisions = detectCollisions(actions)
      if (collisions.length > 0) {
        console.warn('[ActionCollisions] Detected hotkey collisions:')
        collisions.forEach((c: CollisionWarning) => console.warn(`  ${c.message}`))
      }
    }
  }, [])

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      tracer.enable()
    }
    return () => {
      tracer.disable()
    }
  }, [tracer])

  return (
    <>
      <AppShell
        topBar={<TopBar appName="English OS" screenTitle={currentScreen.title} />}
        sidebar={(
          <Sidebar
            items={sidebarItems}
            sectionTitles={SECTION_TITLES}
            categoryOrder={CATEGORY_ORDER}
            screenOrderByCategory={SCREEN_ORDER_BY_CATEGORY}
            footer={(
              <Text dimColor>
                {sidebarFooterText}
              </Text>
            )}
          />
        )}
        statusBar={(
          <StatusBar mode={commandSession.mode} />
        )}
        sidebarPosition="fixed"
        scrollContent
      >
        <AppContentRegion />
      </AppShell>
      {commandSession.mode === 'navigation' && (
        <HotkeyHintBar maxHints={6} />
      )}
      {process.env.NODE_ENV === 'development' && (
        <KeyboardDebugInspector tracer={tracer} />
      )}
    </>
  )
}

function TuiAppSessionLayer({
  appFields,
  refreshAppData,
  runner,
}: {
  appFields: AppDataFields
  refreshAppData: () => Promise<void>
  runner: ProcessRunner
}) {
  const commandSession = useCommandSession({
    runner,
    onExit: () => {
      void refreshAppData()
    },
  })

  const providerValue = useMemo<AppDataFields>(() => ({
    ...appFields,
    terminalOutput: commandSession.output,
    terminalStatus: commandSession.status,
    activeCommand: commandSession.activeCommand,
    terminalExitCode: commandSession.exitCode,
    refreshAppData,
  }), [appFields, commandSession.activeCommand, commandSession.exitCode, commandSession.output, commandSession.status, refreshAppData])

  const prompt = commandSession.mode === 'process' ? 'stdin>' : 'eng>'
  const placeholder = commandSession.mode === 'process'
    ? 'Send input to the running command...'
    : 'Type a command...'

  useEffect(() => {
    if (commandSession.mode === 'process' && commandSession.status === 'exited') {
      commandSession.deactivate()
    }
  }, [commandSession.deactivate, commandSession.mode, commandSession.status])

  return (
    <AppDataProvider {...providerValue}>
      <Box flexDirection="column">
        <AppShellWithNav
          commandSession={commandSession}
          isOnboarded={Boolean(appFields.profile && appFields.progress)}
        />
        {commandSession.mode !== 'navigation' ? (
          <Box flexDirection="column" paddingX={1} marginTop={1}>
            <Text bold>Command Line</Text>
            <CommandBar
              mode={commandSession.mode}
              value={commandSession.input}
              onChange={commandSession.setInput}
              onSubmit={commandSession.submit}
              prompt={prompt}
              placeholder={placeholder}
            />
          </Box>
        ) : null}
      </Box>
    </AppDataProvider>
  )
}

function TuiAppRuntime({
  appFields,
  refreshAppData,
  runner,
  registry,
  defaultScreen,
}: {
  appFields: AppDataFields
  refreshAppData: () => Promise<void>
  runner: ProcessRunner
  registry: ScreenRegistry
  defaultScreen: string
}) {
  // ScreenProvider wraps FrameworkProvider because runeframe's navigation hooks
  // (useNavigationState, useNavigationActions) depend on screen context being
  // available before FrameworkProvider mounts its internal NavigationProvider.
  // Without this outer ScreenProvider, hooks called during the initial render
  // throw because no ScreenContext exists yet. This is a known framework layering
  // requirement as of runeframe 0.4.6.
  return (
    <ScreenProvider registry={registry} defaultScreen={defaultScreen}>
      <FrameworkProvider
        registry={registry}
        defaultScreen={defaultScreen}
        withRegionProvider
        defaultRegion="content"
      >
        <ScopedActionRegistryProvider>
          <TuiAppSessionLayer
            appFields={appFields}
            refreshAppData={refreshAppData}
            runner={runner}
          />
        </ScopedActionRegistryProvider>
      </FrameworkProvider>
    </ScreenProvider>
  )
}

function TuiAppBody({
  registry,
  defaultScreen = 'dashboard',
  commandRunner,
  ...initialFields
}: TuiAppProps) {
  const [appFields, setAppFields] = useState<AppDataFields>(initialFields)
  const { dataDir, contentDir } = appFields

  const runner = useMemo(
    () => commandRunner ?? createCliProcessRunner(dataDir),
    [commandRunner, dataDir],
  )

  const refreshAppData = useCallback(async () => {
    const nextSnapshot = await loadAppSnapshot(dataDir, contentDir)
    setAppFields((current) => ({
      ...current,
      ...nextSnapshot,
    }))
  }, [contentDir, dataDir])

  return (
    <TuiAppRuntime
      appFields={appFields}
      refreshAppData={refreshAppData}
      runner={runner}
      registry={registry}
      defaultScreen={defaultScreen}
    />
  )
}

export function TuiApp(props: TuiAppProps) {
  return <TuiAppBody {...props} />
}
