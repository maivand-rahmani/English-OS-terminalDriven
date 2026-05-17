import { describe, it, expect, vi } from 'vitest'
import { render } from 'ink-testing-library'
import React from 'react'
import {
  FrameworkProvider,
  ScreenRegistry,
} from 'runeframe'
import { AppDataProvider } from '../context/index.js'
import { LessonDetailScreen } from './LessonDetailScreen.js'
import type { AppData } from '../context/index.js'

vi.mock('../context/index.js', async () => {
  const actual = await vi.importActual<typeof import('../context/index.js')>('../context/index.js')
  return {
    ...actual,
    useAppData: vi.fn(),
  }
})

const { useAppData } = await import('../context/index.js')
const mockUseAppData = useAppData as ReturnType<typeof vi.fn>

function createRegistry() {
  const registry = new ScreenRegistry()
  for (const id of ['dashboard', 'lessons', 'lesson-detail']) {
    registry.register({
      id,
      title: id,
      component: () => null,
      sidebar: true,
      category: 'main',
    })
  }
  return registry
}

const registry = createRegistry()

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <FrameworkProvider
      registry={registry}
      defaultScreen="lesson-detail"
      withRegionProvider
      defaultRegion="content"
    >
      <AppDataProvider
        profile={null}
        progress={null}
        sessions={[]}
        mistakes={[]}
        plan={null}
        lessons={[]}
        config={{}}
        aiFeedback={[]}
        weeklyStats={{ streak: 0, weeklyMinutes: 0, outputDaysThisWeek: 0, weeklySpeakingMinutes: 0, weeklyWritingWords: 0 }}
        mistakePatterns={[]}
        dataDir=""
        contentDir=""
      >
        {children}
      </AppDataProvider>
    </FrameworkProvider>
  )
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
      vocabulary: 'A2' as const,
      listening: 'B1' as const,
      speaking: 'B1' as const,
      writing: 'A2' as const,
    },
    skillScores: {
      grammar: 40,
      vocabulary: 20,
      listening: 40,
      speaking: 40,
      writing: 20,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function createProgress() {
  return {
    skillScores: {
      grammar: 40,
      vocabulary: 20,
      listening: 40,
      speaking: 40,
      writing: 20,
    },
    completedTopics: [],
    scoreEvents: [],
    lessonChecklistState: {
      'b1-present-perfect': ['c1'],
    },
  }
}

function createLessons() {
  return [
    {
      id: 'b1-present-perfect',
      title: 'Present Perfect vs Past Simple',
      level: 'B1' as const,
      track: 'grammar' as const,
      estimatedMinutes: 25,
      tags: ['grammar'],
      explanation: { english: 'Use present perfect for life experience.' },
      examples: [{ english: 'I have visited London.' }],
      checklist: [
        { id: 'c1', label: 'Understand the rule', required: true },
        { id: 'c2', label: 'Complete practice', required: true },
      ],
    },
  ]
}

function makeAppData(overrides: Partial<AppData> = {}): AppData {
  return {
    profile: null,
    progress: null,
    sessions: [],
    mistakes: [],
    plan: null,
    lessons: [],
    config: {} as Record<string, unknown>,
    aiFeedback: [],
    weeklyStats: { streak: 0, weeklyMinutes: 0, outputDaysThisWeek: 0, weeklySpeakingMinutes: 0, weeklyWritingWords: 0 },
    mistakePatterns: [],
    dataDir: '',
    contentDir: '',
    selectedLessonId: null,
    setSelectedLessonId: vi.fn(),
    ...overrides,
  }
}

describe('LessonDetailScreen (V3)', () => {
  it('renders lesson content and checklist for selected lesson', () => {
    mockUseAppData.mockReturnValue(makeAppData({
      profile: createProfile(),
      progress: createProgress(),
      lessons: createLessons(),
      selectedLessonId: 'b1-present-perfect',
    }))
    const { lastFrame } = render(
      <Wrapper>
        <LessonDetailScreen />
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Lesson Detail')
    expect(frame).toContain('Lesson Content')
    expect(frame).toContain('Present Perfect vs Past Simple')
    expect(frame).toContain('Checklist')
    expect(frame).toContain('Understand the rule')
  })

  it('renders EmptyState when no profile', () => {
    mockUseAppData.mockReturnValue(makeAppData({
      profile: null,
      progress: null,
    }))
    const { lastFrame } = render(
      <Wrapper>
        <LessonDetailScreen />
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Create a profile to view lessons')
  })

  it('renders EmptyState when no lesson is selected', () => {
    mockUseAppData.mockReturnValue(makeAppData({
      profile: createProfile(),
      progress: createProgress(),
      lessons: createLessons(),
      selectedLessonId: null,
    }))
    const { lastFrame } = render(
      <Wrapper>
        <LessonDetailScreen />
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Select a lesson from the Lessons screen to view details')
  })

  it('delegates left/right arrows to RegionProvider (screen owns only Up/Down/Enter)', () => {
    mockUseAppData.mockReturnValue(makeAppData({
      profile: createProfile(),
      progress: createProgress(),
      lessons: createLessons(),
      selectedLessonId: 'b1-present-perfect',
    }))
    const { lastFrame } = render(
      <Wrapper>
        <LessonDetailScreen />
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[↑↓] Select item')
    expect(frame).toContain('[Enter] Toggle')
    expect(frame).not.toContain('[←]')
    expect(frame).not.toContain('[→]')
  })

  it('renders EmptyState when lesson not found', () => {
    mockUseAppData.mockReturnValue(makeAppData({
      profile: createProfile(),
      progress: createProgress(),
      lessons: createLessons(),
      selectedLessonId: 'nonexistent-lesson',
    }))
    const { lastFrame } = render(
      <Wrapper>
        <LessonDetailScreen />
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Lesson not found')
  })
})
