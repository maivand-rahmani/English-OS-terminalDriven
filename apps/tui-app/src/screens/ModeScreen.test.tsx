import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import {
  FrameworkProvider,
  ScreenRegistry,
} from 'runeframe'
import { AppDataProvider } from '../context/index.js'
import { ModeScreen } from './ModeScreen.js'

function createRegistry() {
  const registry = new ScreenRegistry()
  for (const id of ['dashboard', 'mode', 'plan', 'lessons', 'review', 'speak', 'write']) {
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
      defaultScreen="mode"
      withRegionProvider
      defaultRegion="content"
    >
      {children}
    </FrameworkProvider>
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
    weeklyStats: { streak: 0, weeklyMinutes: 0, outputDaysThisWeek: 0, weeklySpeakingMinutes: 0, weeklyWritingWords: 0 },
    mistakePatterns: [] as any[],
    dataDir: '',
    contentDir: '',
  }
}

describe('ModeScreen (V3)', () => {
  it('renders mode list', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          mistakes={[]}
          plan={{
            date: '2026-05-14',
            generated: '2026-05-14T10:00:00.000Z',
            estimatedMinutes: 30,
            tasks: [
              {
                id: 't1',
                type: 'practice',
                description: 'Practice',
                estimatedMinutes: 10,
                priority: 'medium',
              },
            ],
          }}
        >
          <ModeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Study Mode')
    expect(frame).toContain('Mode Selection')
    expect(frame).toContain('Plan Mode')
    expect(frame).toContain('Lesson Mode')
    expect(frame).toContain('Review Mode')
    expect(frame).toContain('Output Mode')
  })

  it('delegates left/right arrows to RegionProvider (screen owns only Up/Down/Enter)', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider
          {...defaults()}
          mistakes={[]}
          plan={{
            date: '2026-05-14',
            generated: '2026-05-14T10:00:00.000Z',
            estimatedMinutes: 30,
            tasks: [
              {
                id: 't1',
                type: 'practice',
                description: 'Practice',
                estimatedMinutes: 10,
                priority: 'medium',
              },
            ],
          }}
        >
          <ModeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[↑↓] Select mode')
    expect(frame).toContain('[Enter] Open')
    expect(frame).not.toContain('[←]')
    expect(frame).not.toContain('[→]')
  })

  it('shows footer shortcuts', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <ModeScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[↑↓] Select mode')
    expect(frame).toContain('[Enter] Open')
    expect(frame).toContain('[Esc] Back')
  })
})
