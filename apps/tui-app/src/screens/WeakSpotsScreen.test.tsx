import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from 'runeframe'
import { AppDataProvider } from '../context/index.js'
import { WeakSpotsScreen } from './WeakSpotsScreen.js'
import type { SkillTrack, Mistake, MistakePattern } from '../types.js'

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
    mistakePatterns: [] as MistakePattern[],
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
      speaking: 'A2' as const,
      writing: 'B1' as const,
    },
    skillScores: {
      grammar: 55, vocabulary: 45, listening: 20, speaking: 25, writing: 55,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
  }
}

function createProgress() {
  return {
    skillScores: {
      grammar: 55, vocabulary: 45, listening: 20, speaking: 25, writing: 55,
    },
    completedTopics: ['topic-1'],
    lessonChecklistState: {},
    scoreEvents: [],
  }
}

function createMistake(overrides: Partial<Mistake> = {}): Mistake {
  return {
    id: 'mistake-1',
    date: new Date().toISOString(),
    track: 'grammar' as SkillTrack,
    level: 'B1' as const,
    original: 'He go to school',
    correction: 'He goes to school',
    explanation: 'Subject-verb agreement',
    patternTags: ['subject-verb agreement'],
    severity: 'medium' as const,
    resolved: false,
    ...overrides,
  }
}

describe('WeakSpotsScreen', () => {
  it('renders empty state when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <WeakSpotsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Create a profile to view weak spots')
  })

  it('renders empty state when no progress', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()}>
          <WeakSpotsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No weak spots yet')
  })

  it('renders skill weaknesses sorted by score ascending', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()} progress={createProgress()}>
          <WeakSpotsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Listening')
    expect(frame).toContain('Speaking')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('listening')
    expect(frame).toContain('5 weak areas')
  })

  it('renders mistake patterns', () => {
    const patterns: MistakePattern[] = [
      { pattern: 'subject-verb agreement', count: 12, examples: ['He go to school', 'She run fast'] },
      { pattern: 'article usage', count: 8, examples: ['I saw moon'] },
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          mistakePatterns={patterns}
        >
          <WeakSpotsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('subject-verb agreement')
    expect(frame).toContain('article usage')
    expect(frame).toContain('12x')
    expect(frame).toContain('8x')
    expect(frame).toContain('He go to school')
  })

  it('shows recommendation for weakest skill', () => {
    const patterns: MistakePattern[] = [
      { pattern: 'subject-verb agreement', count: 5, examples: ['He go'] },
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          mistakePatterns={patterns}
        >
          <WeakSpotsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Recommendation')
    expect(frame).toContain('Practice')
    expect(frame).toContain('listening')
  })

  it('shows unresolved mistake count', () => {
    const mistakes = [
      createMistake({ id: 'm1' }),
      createMistake({ id: 'm2', track: 'vocabulary' }),
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          mistakes={mistakes}
        >
          <WeakSpotsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('unresolved mistakes')
  })
})
