import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { ThemeProvider } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'
import { ReviewScreen } from './ReviewScreen.js'

function Wrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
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

function dateStr(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d.toISOString()
}

const baseFields = {
  progress: null,
  sessions: [],
  plan: null,
  lessons: [],
  config: {},
  aiFeedback: [],
  weeklyStats: {
    streak: 0,
    weeklyMinutes: 0,
    outputDaysThisWeek: 0,
    weeklySpeakingMinutes: 0,
    weeklyWritingWords: 0,
  },
  mistakePatterns: [],
  dataDir: '',
  contentDir: '',
}

describe('ReviewScreen', () => {
  it('renders review summary with unresolved mistakes count', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={createProfile()}
          mistakes={[
            {
              id: 'm1',
              date: dateStr(5),
              track: 'grammar',
              level: 'B1',
              original: 'I am go',
              correction: 'I go',
              explanation: 'verb form',
              patternTags: [],
              severity: 'medium',
              resolved: false,
            },
          ]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Review Summary')
    expect(frame).toContain('Total due')
    expect(frame).toContain('1 items')
  })

  it('renders mistake list with correction and severity', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={createProfile()}
          mistakes={[
            {
              id: 'm1',
              date: dateStr(2),
              track: 'grammar',
              level: 'B1',
              original: 'I am go to work',
              correction: 'I go to work',
              explanation: 'verb form',
              patternTags: [],
              severity: 'high',
              resolved: false,
            },
          ]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Due Mistakes')
    expect(frame).toContain('I am go to work')
    expect(frame).toContain('I go to work')
    expect(frame).toContain('high')
  })

  it('renders EmptyState when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={null}
          mistakes={[]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No Review Data')
    expect(frame).toContain('Create a profile to start tracking mistakes')
  })

  it('shows empty due state when mistakes array is empty', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={createProfile()}
          mistakes={[]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No items due for review')
  })

  it('shows empty due state when all mistakes are resolved', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={createProfile()}
          mistakes={[
            {
              id: 'm1',
              date: dateStr(5),
              track: 'grammar',
              level: 'B1',
              original: 'I am go',
              correction: 'I go',
              explanation: 'verb form',
              patternTags: [],
              severity: 'medium',
              resolved: true,
            },
          ]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No items due for review')
  })

  it('renders footer with keyboard shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={createProfile()}
          mistakes={[]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Select mistake')
    expect(frame).toContain('[Enter] Practice')
    expect(frame).toContain('[R] Refresh')
    expect(frame).toContain('[Esc] Back')
  })

  it('renders top mistake patterns in review summary', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...baseFields}
          profile={createProfile()}
          mistakes={[
            {
              id: 'm1',
              date: dateStr(5),
              track: 'grammar',
              level: 'B1',
              original: 'I am go',
              correction: 'I go',
              explanation: 'verb form',
              patternTags: [],
              severity: 'medium',
              resolved: false,
            },
          ]}
          mistakePatterns={[
            { pattern: 'Present Simple', count: 5, examples: ['I am go', 'She am'] },
            { pattern: 'Articles', count: 3, examples: ['the car', 'a apple'] },
          ]}
        >
          <ReviewScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Top Patterns')
    expect(frame).toContain('Present Simple')
    expect(frame).toContain('(5x)')
    expect(frame).toContain('Articles')
    expect(frame).toContain('(3x)')
  })
})
