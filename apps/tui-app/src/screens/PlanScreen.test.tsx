import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { PlanScreen } from './PlanScreen.js'
import type { DailyPlan, PlanTask } from '../types.js'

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

function createWeeklyStats() {
  return {
    streak: 0,
    weeklyMinutes: 0,
    outputDaysThisWeek: 0,
    weeklySpeakingMinutes: 0,
    weeklyWritingWords: 0,
  }
}

function createPlan(tasks: PlanTask[], estimatedMinutes: number): DailyPlan {
  return {
    date: '2026-05-14',
    generated: '2026-05-14T10:00:00.000Z',
    estimatedMinutes,
    tasks,
  }
}

const noProfileProps = {
  profile: null,
  progress: null,
  sessions: [] as any[],
  mistakes: [] as any[],
  plan: null as DailyPlan | null,
  lessons: [] as any[],
  config: {} as Record<string, unknown>,
  aiFeedback: [] as unknown[],
  weeklyStats: createWeeklyStats(),
  mistakePatterns: [] as any[],
  dataDir: '',
  contentDir: '',
}

function propsWithProfile(overrides: Partial<typeof noProfileProps> = {}) {
  return {
    ...noProfileProps,
    profile: createProfile(),
    progress: createProgress(),
    ...overrides,
  }
}

describe('PlanScreen (V3)', () => {
  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...noProfileProps}>
          <PlanScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Welcome to English OS')
  })

  it('renders EmptyState when plan is null', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWithProfile({ plan: null })}>
          <PlanScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No plan for today')
  })

  it('renders EmptyState when plan has no tasks', () => {
    const emptyPlan = createPlan([], 0)
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWithProfile({ plan: emptyPlan })}>
          <PlanScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No plan for today')
  })

  it('renders plan tasks with task type symbols and badges', () => {
    const plan = createPlan([
      {
        id: 'task-1',
        type: 'lesson',
        description: 'Present Perfect lesson',
        estimatedMinutes: 20,
        priority: 'medium',
        track: 'grammar',
      },
      {
        id: 'task-2',
        type: 'output',
        description: 'Speaking output',
        estimatedMinutes: 15,
        priority: 'high',
      },
    ], 35)
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWithProfile({ plan })}>
          <PlanScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain("Today's Plan")
    expect(frame).toContain('Present Perfect lesson')
    expect(frame).toContain('Speaking output')
    expect(frame).toContain('2 tasks')
    expect(frame).toContain('35 min total')
  })

  it('shows footer with keyboard shortcuts', () => {
    const plan = createPlan([
      {
        id: 'task-1',
        type: 'lesson',
        description: 'Test lesson',
        estimatedMinutes: 10,
        priority: 'low',
      },
    ], 10)
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...propsWithProfile({ plan })}>
          <PlanScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[Enter] Start lesson')
    expect(frame).toContain('[S] Speak')
    expect(frame).toContain('[W] Write')
    expect(frame).toContain('[L] Lessons')
    expect(frame).toContain('[G] Log')
  })
})
