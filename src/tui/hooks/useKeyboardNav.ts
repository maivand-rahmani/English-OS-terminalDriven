import { useInput } from 'ink'
import type { Profile } from '../../core/schemas/profile.js'
import type { Progress } from '../../core/schemas/progress.js'
import type { RunningCommand } from '../commandRunner.js'
import type { Screen, CommandMode } from './useAppState.js'

export interface UseKeyboardNavOptions {
  screen: Screen
  setScreen: (screen: Screen) => void
  commandMode: CommandMode
  setCommandMode: (mode: CommandMode) => void
  setCommandInput: (input: string) => void
  currentProfile: Profile | null
  currentProgress: Progress | null
  runningCommand: RunningCommand | null
  openCommandBar: (prefill?: string) => void
  handleCommandSubmit: (value: string) => void
  createProfileAndStartPlan: () => Promise<void>
  exit: () => void
}

export function useKeyboardNav({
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
}: UseKeyboardNavOptions): void {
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
}
