import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import {
  FrameworkProvider,
  ScreenRegistry,
  ScopedActionRegistryProvider,
} from 'runeframe'
import { AppDataProvider } from '../context/index.js'
import { ContentPacksScreen } from './ContentPacksScreen.js'
import type { AvailableContentPackInfo, ContentPackInfo } from '../types.js'

function createRegistry() {
  const registry = new ScreenRegistry()
  for (const id of ['dashboard', 'content-packs']) {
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
      defaultScreen="content-packs"
      withRegionProvider
      defaultRegion="content"
    >
      <ScopedActionRegistryProvider>
        {children}
      </ScopedActionRegistryProvider>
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
    packs: [] as ContentPackInfo[],
    availablePacks: [] as AvailableContentPackInfo[],
    refreshAppData: async () => {},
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
      grammar: 50, vocabulary: 55, listening: 20, speaking: 20, writing: 50,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
  }
}

function createPack(overrides: Partial<ContentPackInfo> = {}): ContentPackInfo {
  return {
    packId: 'test-pack',
    name: 'Test Pack',
    version: '1.0.0',
    levels: ['A2', 'B1'],
    tracks: ['grammar', 'vocabulary'],
    lessonCount: 25,
    description: 'A test content pack for learning English.',
    ...overrides,
  }
}

function createAvailablePack(overrides: Partial<AvailableContentPackInfo> = {}): AvailableContentPackInfo {
  return {
    ...createPack(),
    installed: false,
    ...overrides,
  }
}

describe('ContentPacksScreen', () => {
  it('renders empty state when no profile', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()}>
          <ContentPacksScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    expect(lastFrame() ?? '').toContain('Create a profile to manage content packs')
  })

  it('renders empty installed state', () => {
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()}>
          <ContentPacksScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No content packs installed')
    expect(frame).toContain('Open Available Packs and install one with Enter')
  })

  it('renders installed content packs summary', () => {
    const packs = [
      createPack({ packId: 'pack-1', name: 'Master Pack', version: '2.0.0', levels: ['A2', 'B1', 'B2'], tracks: ['grammar', 'vocabulary', 'listening'], lessonCount: 100 }),
      createPack({ packId: 'pack-2', name: 'Business English', version: '1.0.0', levels: ['B1', 'B2'], tracks: ['grammar', 'speaking'], lessonCount: 35 }),
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()} packs={packs}>
          <ContentPacksScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Master Pack')
    expect(frame).toContain('Business English')
    expect(frame).toContain('2 installed')
    expect(frame).toContain('135 lessons')
  })

  it('opens available tab automatically when only bundled packs exist', () => {
    const availablePacks = [
      createAvailablePack({ packId: 'master-pack', name: 'Adaptive English Master Pack', lessonCount: 74 }),
      createAvailablePack({ packId: 'foundation-pack', name: 'Foundation Pack', lessonCount: 0 }),
    ]
    const { lastFrame } = render(
      <Wrapper>
        <AppDataProvider {...defaults()} profile={createProfile()} availablePacks={availablePacks}>
          <ContentPacksScreen />
        </AppDataProvider>
      </Wrapper>,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[Available]')
    expect(frame).toContain('Adaptive English Master Pack')
    expect(frame).toContain('[1]')
    expect(frame).toContain('available')
    expect(frame).toContain('[Enter] Install')
  })
})
