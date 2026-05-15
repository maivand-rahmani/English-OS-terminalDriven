import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import {
  KeyboardScopeProvider,
  ThemeProvider,
  ScopedActionRegistryProvider,
} from 'runeframe'
import { AppDataProvider } from '../context/index.js'
import { PracticeScreen } from './PracticeScreen.js'
import type { SkillTrack } from '../types.js'

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <KeyboardScopeProvider>
        <ScopedActionRegistryProvider>
          {children}
        </ScopedActionRegistryProvider>
      </KeyboardScopeProvider>
    </ThemeProvider>
  )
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
    weeklyStats: {
      streak: 0,
      weeklyMinutes: 0,
      outputDaysThisWeek: 0,
      weeklySpeakingMinutes: 0,
      weeklyWritingWords: 0,
    },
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
      speaking: 'A2' as const,
      writing: 'B1' as const,
    },
    skillScores: {
      grammar: 45, vocabulary: 55, listening: 20, speaking: 35, writing: 50,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
  }
}

function createProgress(scores?: Record<SkillTrack, number>) {
  return {
    skillScores: scores ?? {
      grammar: 45, vocabulary: 55, listening: 20, speaking: 35, writing: 50,
    },
    completedTopics: ['topic-1'],
    lessonChecklistState: {},
    scoreEvents: [],
  }
}

function createLessons() {
  return [
    {
      id: 'grammar-1',
      title: 'Present Simple',
      level: 'A2',
      track: 'grammar',
      estimatedMinutes: 20,
      tags: [],
      explanation: { english: 'Use present simple.' },
      examples: [],
      checklist: [],
      exercises: [
        { id: 'g1', type: 'fill-blank', prompt: 'She ___', answer: 'goes', practiceModes: ['fill_blank'], evaluationMode: 'auto' },
        { id: 'g2', type: 'multiple-choice', prompt: 'Choose', answer: ['go', 'goes'], practiceModes: ['choice'], evaluationMode: 'auto' },
        { id: 'g3', type: 'rewrite', prompt: 'Rewrite', practiceModes: ['rewrite'], evaluationMode: 'self-check' },
      ],
    },
    {
      id: 'vocab-1',
      title: 'Travel',
      level: 'B1',
      track: 'vocabulary',
      estimatedMinutes: 20,
      tags: [],
      explanation: { english: 'Travel words.' },
      examples: [],
      checklist: [],
      exercises: [
        { id: 'v1', type: 'translate', prompt: 'Translate', answer: 'ticket', practiceModes: ['translate'], evaluationMode: 'auto' },
        { id: 'v2', type: 'free-answer', prompt: 'Say a phrase', practiceModes: ['express'], evaluationMode: 'self-check' },
      ],
    },
  ]
}

describe('PracticeScreen', () => {
  it('renders empty state when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <PracticeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    expect(lastFrame() ?? '').toContain('Create a profile to practice')
  })

  it('renders empty state when no progress', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()}>
          <PracticeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    expect(lastFrame() ?? '').toContain('Start learning')
  })

  it('renders practice routes with track options', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          lessons={createLessons()}
        >
          <PracticeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Practice')
    expect(frame).toContain('All Practice Routes')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Writing')
    expect(frame).toContain('Recommended')
  })

  it('shows recommended weakest skill', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          profile={createProfile()}
          progress={createProgress()}
          lessons={createLessons()}
        >
          <PracticeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    expect(lastFrame() ?? '').toContain('Recommended: listening')
  })
})
