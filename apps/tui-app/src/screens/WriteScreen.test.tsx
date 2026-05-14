import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { WriteScreen } from './WriteScreen.js'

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
    currentLevel: 'C1' as const,
    skillLevels: {
      grammar: 'C1' as const,
      vocabulary: 'B2' as const,
      listening: 'B2' as const,
      speaking: 'B1' as const,
      writing: 'C1' as const,
    },
    skillScores: {
      grammar: 75,
      vocabulary: 65,
      listening: 60,
      speaking: 40,
      writing: 75,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('WriteScreen (V3)', () => {
  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <WriteScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No Profile')
    expect(frame).toContain('Create a profile to start writing practice')
  })

  it('renders fallback state when no writing sessions exist', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
        >
          <WriteScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Writing Practice')
    expect(frame).toContain('Run eng write to generate a writing task')
    expect(frame).toContain('No writing sessions yet')
    expect(frame).toContain('No AI writing feedback yet')
  })

  it('renders latest writing response and ai feedback', () => {
    const now = new Date().toISOString()
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          sessions={[
            {
              id: 'w1',
              date: now,
              durationMinutes: 12,
              tracks: ['writing'],
              lessonIds: [],
              speakingMinutes: 0,
              writingWords: 180,
              mistakesCount: 2,
              outputDone: true,
              createdAt: now,
            },
          ]}
          aiFeedback={[
            {
              type: 'writing',
              date: now,
              prompt: 'Write a short diary entry',
              text: 'Today was a productive day',
              feedback: {
                correctedVersion: 'Today was a productive day.',
                mainIssues: ['Article usage'],
                vocabularyUpgrades: ['Use "efficient"'],
                cefrEstimate: 'B2',
                nextTask: 'Write about work updates',
              },
            },
          ]}
        >
          <WriteScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Write a short diary entry')
    expect(frame).toContain('Today was a productive day')
    expect(frame).toContain('CEFR estimate')
    expect(frame).toContain('Article usage')
    expect(frame).toContain('Use "efficient"')
  })

  it('renders footer with keyboard shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
        >
          <WriteScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[Ctrl+W] Write')
    expect(frame).toContain('[Enter] Submit')
    expect(frame).toContain('[Esc] Back')
  })
})
