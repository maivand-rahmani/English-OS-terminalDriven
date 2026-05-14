import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { StatsScreen } from './StatsScreen.js'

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

function createProfile() {
  return {
    id: 'test-id',
    displayName: 'Test',
    nativeLanguage: 'ru' as const,
    targetLanguage: 'en' as const,
    currentLevel: 'B1' as const,
    skillLevels: {
      grammar: 'A2' as const,
      vocabulary: 'B1' as const,
      listening: 'A2' as const,
      speaking: 'A2' as const,
      writing: 'B1' as const,
    },
    skillScores: {
      grammar: 30,
      vocabulary: 45,
      listening: 15,
      speaking: 25,
      writing: 55,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function createProgress() {
  return {
    skillScores: {
      grammar: 30,
      vocabulary: 45,
      listening: 15,
      speaking: 25,
      writing: 55,
    },
    completedTopics: [],
    scoreEvents: [],
    lessonChecklistState: {},
  }
}

function createSessions() {
  const today = new Date().toISOString()
  return [
    {
      id: 's1',
      date: today,
      durationMinutes: 30,
      tracks: ['grammar' as const, 'vocabulary' as const],
      lessonIds: [],
      speakingMinutes: 0,
      writingWords: 0,
      mistakesCount: 2,
      outputDone: false,
      createdAt: today,
    },
    {
      id: 's2',
      date: new Date(Date.now() - 86400000).toISOString(),
      durationMinutes: 45,
      tracks: ['speaking' as const],
      lessonIds: [],
      speakingMinutes: 10,
      writingWords: 0,
      mistakesCount: 0,
      outputDone: true,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ]
}

describe('StatsScreen (V3)', () => {
  it('renders weekly summary with streak and output days', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          sessions={[]}
          weeklyStats={{ streak: 7, weeklyMinutes: 240, outputDaysThisWeek: 5, weeklySpeakingMinutes: 60, weeklyWritingWords: 300 }}
        >
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Weekly Summary')
    expect(frame).toContain('day streak')
    expect(frame).toContain('min this week')
    expect(frame).toContain('output days')
    expect(frame).toContain('5/7')
  })

  it('renders skill scores panel with all five tracks', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Skill Scores')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Vocabulary')
    expect(frame).toContain('Listening')
    expect(frame).toContain('Speaking')
    expect(frame).toContain('Writing')
  })

  it('renders weekly activity panel', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Weekly Activity')
    expect(frame).toContain('Mon')
    expect(frame).toContain('Tue')
    expect(frame).toContain('Wed')
    expect(frame).toContain('Thu')
    expect(frame).toContain('Fri')
    expect(frame).toContain('Sat')
    expect(frame).toContain('Sun')
    expect(frame).toContain('Total')
  })

  it('renders session history with real sessions', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          sessions={createSessions()}
        >
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Session History')
    expect(frame).toContain('30 min')
    expect(frame).toContain('45 min')
  })

  it('shows "No sessions logged yet" when sessions empty', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No sessions logged yet')
  })

  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No Statistics Yet')
  })

  it('renders footer with keyboard shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
        >
          <StatsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[T] Stats')
    expect(frame).toContain('[R] Review')
    expect(frame).toContain('[G] Log')
    expect(frame).toContain('[Esc] Back')
  })
})
