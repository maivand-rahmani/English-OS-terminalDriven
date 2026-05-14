import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { DashboardScreen } from './DashboardScreen.js'

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      {children}
    </ThemeProvider>
  )
}

function createProfile() {
  return {
    id: 'test-id',
    displayName: 'Test',
    nativeLanguage: 'ru' as const,
    targetLanguage: 'en' as const,
    currentLevel: 'A2' as const,
    skillLevels: {
      grammar: 'A2' as const,
      vocabulary: 'A2' as const,
      listening: 'A2' as const,
      speaking: 'A2' as const,
      writing: 'A2' as const,
    },
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function createProgress() {
  return {
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    completedTopics: [],
    scoreEvents: [],
    lessonChecklistState: {},
  }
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

describe('DashboardScreen (V3)', () => {
  it('shows welcome onboarding when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Welcome to English OS')
    expect(frame).toContain('Press Enter to create')
  })

  it('shows null progress triggers onboarding', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()}>
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Welcome to English OS')
  })

  it('shows skills panel, today panel, and weak spots when profile and progress exist', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Skills')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Vocabulary')
    expect(frame).toContain('Listening')
    expect(frame).toContain('Speaking')
    expect(frame).toContain('Writing')
    expect(frame).toContain('Today')
    expect(frame).toContain('Weak spots')
    expect(frame).toContain('[Enter] Run start')
  })

  it('shows level A2 for low scores', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('A2')
  })

  it('shows output missing warning when no sessions exist', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Output required today')
    expect(frame).toContain('missing')
  })

  it('shows output done when session has outputToday true', () => {
    const today = new Date().toISOString()
    const sessions = [
      {
        id: 's1',
        date: today,
        durationMinutes: 30,
        tracks: ['speaking' as const],
        lessonIds: [],
        speakingMinutes: 10,
        writingWords: 0,
        mistakesCount: 0,
        outputDone: true,
        createdAt: today,
      },
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          sessions={sessions}
        >
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('done')
  })

  it('shows level, streak, and output status in header', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <DashboardScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Level')
    expect(frame).toContain('Streak')
    expect(frame).toContain('Output today')
  })
})
