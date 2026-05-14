import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { LogScreen } from './LogScreen.js'

function Wrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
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

function createSessions() {
  return [
    {
      id: 's1',
      date: '2026-05-14T10:00:00.000Z',
      durationMinutes: 30,
      tracks: ['grammar' as const, 'vocabulary' as const],
      lessonIds: ['l1'],
      speakingMinutes: 0,
      writingWords: 0,
      mistakesCount: 2,
      outputDone: false,
      notes: 'Focused on grammar',
      createdAt: '2026-05-14T10:00:00.000Z',
    },
    {
      id: 's2',
      date: '2026-05-13T10:00:00.000Z',
      durationMinutes: 45,
      tracks: ['speaking' as const],
      lessonIds: ['l2'],
      speakingMinutes: 10,
      writingWords: 0,
      mistakesCount: 1,
      outputDone: true,
      createdAt: '2026-05-13T10:00:00.000Z',
    },
    {
      id: 's3',
      date: '2026-05-12T10:00:00.000Z',
      durationMinutes: 60,
      tracks: ['writing' as const],
      lessonIds: ['l3'],
      speakingMinutes: 0,
      writingWords: 200,
      mistakesCount: 3,
      outputDone: true,
      notes: 'Writing practice',
      createdAt: '2026-05-12T10:00:00.000Z',
    },
  ]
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

describe('LogScreen (V3)', () => {
  it('renders session list with summary stats', () => {
    const sessions = createSessions()
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          sessions={sessions}
        >
          <LogScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Session Log')
    expect(frame).toContain('Total:')
    expect(frame).toContain('Study time')
    expect(frame).toContain('Sessions:')
    expect(frame).toContain('Avg session')
    expect(frame).toContain('Recent Sessions')
    expect(frame).toContain('grammar')
    expect(frame).toContain('vocabulary')
    expect(frame).toContain('speaking')
    expect(frame).toContain('[G] Log new session')
    expect(frame).toContain('[Esc] Back')
  })

  it('renders EmptyState when no sessions', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
        >
          <LogScreen />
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
          <LogScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Create a profile to view session history')
  })

  it('shows total study time from sessions sum', () => {
    const sessions = createSessions()
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          sessions={sessions}
        >
          <LogScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    // 30 + 45 + 60 = 135 minutes = 2h 15m
    expect(frame).toContain('2h 15m')
  })

  it('shows output done and no output indicators', () => {
    const sessions = createSessions()
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          sessions={sessions}
        >
          <LogScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('done')
    expect(frame).toContain('no output')
  })

  it('shows truncated notes', () => {
    const sessions = [
      {
        id: 's1',
        date: '2026-05-14T10:00:00.000Z',
        durationMinutes: 30,
        tracks: ['grammar' as const],
        lessonIds: [],
        speakingMinutes: 0,
        writingWords: 0,
        mistakesCount: 0,
        outputDone: true,
        notes: 'This is a much longer study note that definitely exceeds eighty characters in length so it should get truncated with ellipsis',
        createdAt: '2026-05-14T10:00:00.000Z',
      },
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          sessions={sessions}
        >
          <LogScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('...')
  })
})
