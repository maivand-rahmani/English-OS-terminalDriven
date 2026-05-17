import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import {
  FrameworkProvider,
  ScreenRegistry,
} from 'runeframe'
import { AppDataProvider } from '../context/index.js'
import { LessonsScreen } from './LessonsScreen.js'

function createRegistry() {
  const registry = new ScreenRegistry()
  for (const id of ['dashboard', 'lessons', 'lesson-detail', 'plan']) {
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
      defaultScreen="lessons"
      withRegionProvider
      defaultRegion="content"
    >
      {children}
    </FrameworkProvider>
  )
}

function createProfile(level: 'A2' | 'B1' | 'B2' | 'C1' | 'C2' = 'B1') {
  return {
    id: 'test-id',
    displayName: 'Test',
    nativeLanguage: 'ru' as const,
    targetLanguage: 'en' as const,
    currentLevel: level,
    skillLevels: {
      grammar: level,
      vocabulary: level,
      listening: level,
      speaking: level,
      writing: level,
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
    completedTopics: ['grammar-tenses'],
    scoreEvents: [],
    lessonChecklistState: {},
  }
}

function createWeeklyStats() {
  return {
    streak: 0,
    weeklyMinutes: 0,
    outputDaysThisWeek: 0,
    weeklySpeakingMinutes: 0,
    weeklyWritingWords: 0,
  }
}

function createLessons() {
  return [
    {
      id: 'grammar-tenses',
      title: 'Verb Tenses Overview',
      level: 'B1',
      track: 'grammar',
      estimatedMinutes: 25,
      tags: ['grammar', 'tenses'],
      explanation: { english: 'Lesson explanation' },
      examples: [{ english: 'I have been there.' }],
      checklist: [{ id: 'c1', label: 'Understand usage', required: true }],
    },
    {
      id: 'vocab-daily',
      title: 'Everyday Vocabulary',
      level: 'A2',
      track: 'vocabulary',
      estimatedMinutes: 15,
      tags: ['vocabulary', 'daily'],
      explanation: { english: 'Routine words' },
      examples: [{ english: 'I wake up early.' }],
      checklist: [{ id: 'c1', label: 'Use 10 words', required: true }],
    },
  ]
}

const defaultProps = {
  profile: null as ReturnType<typeof createProfile> | null,
  progress: null as ReturnType<typeof createProgress> | null,
  sessions: [] as any[],
  mistakes: [] as any[],
  plan: null,
  lessons: [] as any[],
  config: {} as Record<string, unknown>,
  aiFeedback: [] as unknown[],
  weeklyStats: createWeeklyStats(),
  mistakePatterns: [] as any[],
  dataDir: '',
  contentDir: '',
}

function propsWith(overrides: Partial<typeof defaultProps> = {}) {
  return { ...defaultProps, ...overrides }
}

describe('LessonsScreen', () => {
  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith()}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No Lessons Available')
  })

  it('renders empty state when there are no lessons', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({ profile: createProfile(), progress: createProgress() })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No lessons available')
  })

  it('renders empty state when all lessons are above profile level', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({
          profile: createProfile('A2'),
          progress: createProgress(),
          lessons: [{
            id: 'c1-advanced',
            title: 'Advanced Grammar',
            level: 'C1',
            track: 'grammar',
            estimatedMinutes: 30,
            tags: ['grammar'],
            explanation: { english: 'Advanced grammar' },
            examples: [{ english: 'Example' }],
            checklist: [{ id: 'c1', label: 'Complete', required: true }],
          }],
        })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No lessons for your level')
  })

  it('renders lessons grouped by track with selected indicator', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({
          profile: createProfile(),
          progress: createProgress(),
          lessons: createLessons(),
        })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Lessons')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Vocabulary')
    expect(frame).toContain('Verb Tenses Overview')
    expect(frame).toContain('Everyday Vocabulary')
    expect(frame).toContain('Selected:')
  })

  it('delegates left/right arrows to RegionProvider (screen owns only Up/Down/Enter)', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({
          profile: createProfile(),
          progress: createProgress(),
          lessons: createLessons(),
        })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[↑↓] Navigate')
    expect(frame).toContain('[Enter] Open')
    expect(frame).not.toContain('[←]')
    expect(frame).not.toContain('[→]')
  })

  it('shows navigation footer', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({
          profile: createProfile(),
          progress: createProgress(),
          lessons: createLessons(),
        })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[↑↓] Navigate')
    expect(frame).toContain('[Enter] Open')
    expect(frame).toContain('[Esc] Back')
  })

  it('shows completed status for finished lessons', () => {
    const progress = createProgress()
    progress.completedTopics = ['grammar-tenses']
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({
          profile: createProfile(),
          progress,
          lessons: createLessons(),
        })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('completed')
    expect(frame).toContain('pending')
  })

  it('filters out lessons above profile level', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWith({
          profile: createProfile('A2'),
          progress: createProgress(),
          lessons: createLessons(),
        })}>
          <LessonsScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Everyday Vocabulary')
    expect(frame).not.toContain('Verb Tenses Overview')
    expect(frame).toContain('1 of 2 lessons')
  })
})
