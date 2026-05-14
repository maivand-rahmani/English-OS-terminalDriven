import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { ConfigScreen } from './ConfigScreen.js'

function Wrapper({ children }: { children: import('react').ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
}

function createProfile() {
  return {
    id: 'cfg-id',
    displayName: 'Test Learner',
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
      grammar: 50,
      vocabulary: 55,
      listening: 20,
      speaking: 20,
      writing: 50,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
  }
}

function emptyWeeklyStats() {
  return { streak: 0, weeklyMinutes: 0, outputDaysThisWeek: 0, weeklySpeakingMinutes: 0, weeklyWritingWords: 0 }
}

function baseProps(overrides: Record<string, unknown> = {}) {
  return {
    profile: null,
    progress: null,
    sessions: [] as any[],
    mistakes: [] as any[],
    plan: null,
    lessons: [] as any[],
    config: {} as Record<string, unknown>,
    aiFeedback: [] as unknown[],
    weeklyStats: emptyWeeklyStats(),
    mistakePatterns: [] as any[],
    dataDir: '',
    contentDir: '',
    ...overrides,
  }
}

describe('ConfigScreen (V3)', () => {
  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...baseProps({ profile: null, progress: null })}>
          <ConfigScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Create a profile to configure settings')
  })

  it('renders configuration file not found when no dataDir', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...baseProps({ profile: createProfile(), dataDir: '' })}>
          <ConfigScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Configuration file not found')
  })

  it('renders profile info when profile exists', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...baseProps({ profile: createProfile(), dataDir: '/tmp/data', contentDir: '/tmp/content' })}>
          <ConfigScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Configuration')
    expect(frame).toContain('Test Learner')
    expect(frame).toContain('ru')
    expect(frame).toContain('en')
    expect(frame).toContain('B1')
  })

  it('renders settings list with demo values', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...baseProps({
          profile: createProfile(),
          dataDir: '/tmp/data',
          contentDir: '/tmp/content',
          config: {
            dailyGoalMinutes: 120,
            uiLanguage: 'en-ru-hints',
            ai: {
              enabled: true,
              baseUrl: 'https://opencode.ai/zen/go/v1',
              model: 'deepseek-v4-flash',
            },
            dataDir: '~/.english-os',
          },
        })}>
          <ConfigScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Settings')
    expect(frame).toContain('120 min')
    expect(frame).toContain('/tmp/data')
    expect(frame).toContain('/tmp/content')
    expect(frame).toContain('AI enabled')
    expect(frame).toContain('Yes')
    expect(frame).toContain('deepseek-v4-flash')
  })

  it('renders footer with keyboard shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...baseProps({ profile: createProfile(), dataDir: '/tmp/data', contentDir: '/tmp/content' })}>
          <ConfigScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[C] Config')
    expect(frame).toContain('[Enter] Edit')
    expect(frame).toContain('[Esc] Back')
  })
})
