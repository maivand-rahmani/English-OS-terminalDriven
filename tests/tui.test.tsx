import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { SkillBar } from '../src/tui/components/SkillBar.js'
import { DashboardScreen } from '../src/tui/screens/DashboardScreen.js'

const DEFAULT_CONFIG = {
  dailyGoalMinutes: 120,
  uiLanguage: 'en-ru-hints',
  ai: {
    enabled: true,
    baseUrl: 'https://opencode.ai/zen/go/v1',
    model: 'deepseek-v4-flash',
  },
  dataDir: '~/.english-os',
}

describe('SkillBar', () => {
  it('renders name, level, and score', () => {
    const { lastFrame } = render(<SkillBar name="Grammar" level="B1" score={72} />)
    const frame = lastFrame()
    expect(frame).toContain('Grammar')
    expect(frame).toContain('B1')
    expect(frame).toContain('72')
  })

  it('renders score 0', () => {
    const { lastFrame } = render(<SkillBar name="Listening" level="A2" score={0} />)
    const frame = lastFrame()
    expect(frame).toContain('Listening')
    expect(frame).toContain('A2')
    expect(frame).toContain('0')
  })

  it('renders score 100', () => {
    const { lastFrame } = render(<SkillBar name="Writing" level="C2" score={100} />)
    const frame = lastFrame()
    expect(frame).toContain('Writing')
    expect(frame).toContain('C2')
    expect(frame).toContain('100')
  })

  it('renders filled bar characters based on score', () => {
    const { lastFrame: full } = render(<SkillBar name="Test" level="C2" score={100} barWidth={10} />)
    const fullFrame = full()
    // Score 100 = 10 filled bars
    expect(fullFrame).toContain('\u2588'.repeat(10))

    const { lastFrame: half } = render(<SkillBar name="Test" level="B2" score={50} barWidth={10} />)
    const halfFrame = half()
    // Score 50 = 5 filled, 5 empty
    expect(halfFrame).toContain('\u2588'.repeat(5) + '\u2591'.repeat(5))
  })
})

describe('DashboardScreen', () => {
  it('shows welcome message when no profile', () => {
    const { lastFrame } = render(
      <DashboardScreen profile={null} progress={null} sessions={[]} config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame()
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Welcome')
    expect(frame).toContain('eng start')
  })

  it('shows skills panel when profile exists', () => {
    const profile = {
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

    const progress = {
      skillScores: {
        grammar: 10,
        vocabulary: 10,
        listening: 5,
        speaking: 5,
        writing: 5,
      },
      completedTopics: [],
      scoreEvents: [],
    }

    const { lastFrame } = render(
      <DashboardScreen profile={profile} progress={progress} sessions={[]} config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame()
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Skills')
    expect(frame).toContain('Today')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Weak spots')
  })

  it('shows output missing when no sessions today', () => {
    const profile = {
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

    const progress = {
      skillScores: {
        grammar: 10,
        vocabulary: 10,
        listening: 5,
        speaking: 5,
        writing: 5,
      },
      completedTopics: [],
      scoreEvents: [],
    }

    const { lastFrame } = render(
      <DashboardScreen profile={profile} progress={progress} sessions={[]} config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame()
    expect(frame).toContain('Output required today')
  })
})
