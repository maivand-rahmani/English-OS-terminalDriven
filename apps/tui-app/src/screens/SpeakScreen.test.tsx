import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { SpeakScreen } from './SpeakScreen.js'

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
      grammar: 'B1' as const,
      vocabulary: 'B1' as const,
      listening: 'A2' as const,
      speaking: 'B1' as const,
      writing: 'A2' as const,
    },
    skillScores: {
      grammar: 45,
      vocabulary: 50,
      listening: 20,
      speaking: 40,
      writing: 15,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('SpeakScreen (V3)', () => {
  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <SpeakScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No Profile')
    expect(frame).toContain('Create a profile to start speaking practice')
  })

  it('renders fallback state when no speaking sessions exist', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
        >
          <SpeakScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Speaking Practice')
    expect(frame).toContain('Run eng speak to generate your next speaking prompt')
    expect(frame).toContain('No speaking sessions yet')
  })

  it('renders latest speaking response and ai feedback', () => {
    const now = new Date().toISOString()
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          sessions={[
            {
              id: 's1',
              date: now,
              durationMinutes: 8,
              tracks: ['speaking'],
              lessonIds: ['lesson-1'],
              speakingMinutes: 8,
              writingWords: 0,
              mistakesCount: 1,
              outputDone: true,
              notes: 'I spoke about my morning routine.',
              createdAt: now,
            },
          ]}
          lessons={[
            {
              id: 'lesson-1',
              title: 'Morning Routine Speaking',
              level: 'B1',
              track: 'speaking',
              estimatedMinutes: 10,
              tags: [],
              explanation: { english: 'Explain routine' },
              examples: [],
              checklist: [],
              productionTask: {
                mode: 'speaking',
                prompt: 'Describe your morning routine.',
              },
            },
          ]}
          aiFeedback={[
            {
              type: 'speaking',
              date: now,
              sessionId: 's1',
              feedback: {
                fluency: 72,
                grammar: 68,
                vocabulary: 70,
                clarity: 75,
                strongPoint: 'Clear sequencing of events',
                corrections: [
                  {
                    original: 'I am go to work',
                    corrected: 'I go to work',
                    explanation: 'Use present simple',
                  },
                ],
                nextDrill: 'Practice past tense narratives',
              },
            },
          ]}
        >
          <SpeakScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Describe your morning routine.')
    expect(frame).toContain('I spoke about my morning routine.')
    expect(frame).toContain('Fluency')
    expect(frame).toContain('Clear sequencing of events')
    expect(frame).toContain('I am go to work')
    expect(frame).toContain('Practice past tense narratives')
  })

  it('renders footer with keyboard shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
        >
          <SpeakScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[Ctrl+S] Start recording')
    expect(frame).toContain('[Enter] Submit')
    expect(frame).toContain('[Esc] Back')
  })
})
