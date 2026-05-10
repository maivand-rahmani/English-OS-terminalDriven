import { useApp } from 'ink'
import type { Profile } from '../core/schemas/profile.js'
import type { Progress, StudySession } from '../core/schemas/progress.js'
import type { CommandRunner } from './commandRunner.js'
import { CommandBar } from './components/CommandBar.js'
import { useAppState } from './hooks/useAppState.js'
import { useKeyboardNav } from './hooks/useKeyboardNav.js'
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

export function TuiApp({
  profile,
  progress,
  sessions,
  dataDir,
  contentDir,
  commandRunner,
}: TuiAppProps) {
  const { exit } = useApp()

  const {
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
    handleCommandSubmit,
    openCommandBar,
    createProfileAndStartPlan,
  } = useAppState({
    dataDir,
    contentDir,
    initialProfile: profile,
    initialProgress: progress,
    initialSessions: sessions,
    commandRunner,
  })

  useKeyboardNav({
    screen,
    setScreen,
    commandMode,
    setCommandMode,
    setCommandInput,
    currentProfile,
    currentProgress,
    runningCommand,
    openCommandBar,
    handleCommandSubmit,
    createProfileAndStartPlan,
    exit,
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
        <StatsScreen
          progress={currentProgress}
          sessions={currentSessions}
          dataDir={dataDir}
        />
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
