import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { TerminalScreen } from './TerminalScreen.js'

function Wrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
}

function defaults() {
  return {
    profile: null as null,
    progress: null as null,
    sessions: [] as any[],
    mistakes: [] as any[],
    plan: null as null,
    lessons: [] as any[],
    config: {} as Record<string, unknown>,
    aiFeedback: [] as unknown[],
    weeklyStats: { streak: 0, weeklyMinutes: 0, outputDaysThisWeek: 0, weeklySpeakingMinutes: 0, weeklyWritingWords: 0 },
    mistakePatterns: [] as any[],
    dataDir: '',
    contentDir: '',
  }
}

describe('TerminalScreen (V3)', () => {
  it('renders empty terminal output state', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <TerminalScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Terminal')
    expect(frame).toContain('[Idle]')
  })

  it('renders running process output', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          terminalOutput={[
            { text: '$ start\n', stream: 'stdout' },
            { text: 'Plan generated\n', stream: 'stdout' },
          ]}
          activeCommand="start"
          terminalStatus="running"
        >
          <TerminalScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[Running... start]')
    expect(frame).toContain('start')
    expect(frame).toContain('Plan generated')
  })

  it('renders idle state after command', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          terminalOutput={[
            { text: '$ stats\n', stream: 'stdout' },
            { text: '[exit 0]\n', stream: 'stdout' },
          ]}
          activeCommand="stats"
          terminalStatus="idle"
        >
          <TerminalScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[Idle stats]')
    expect(frame).toContain('[exit 0]')
  })

  it('renders footer with shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <TerminalScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[:] Command')
    expect(frame).toContain('[Esc] Back')
    expect(frame).toContain('[Q] Quit')
  })
})
