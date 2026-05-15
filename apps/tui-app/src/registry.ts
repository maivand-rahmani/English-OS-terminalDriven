import React from 'react'
import { ScreenRegistry } from 'runeframe'
import { DashboardScreen } from './screens/DashboardScreen.js'
import { PlanScreen } from './screens/PlanScreen.js'
import { LessonsScreen } from './screens/LessonsScreen.js'
import { StatsScreen } from './screens/StatsScreen.js'
import { ReviewScreen } from './screens/ReviewScreen.js'
import { SpeakScreen } from './screens/SpeakScreen.js'
import { WriteScreen } from './screens/WriteScreen.js'
import { ConfigScreen } from './screens/ConfigScreen.js'
import { TerminalScreen } from './screens/TerminalScreen.js'
import { LogScreen } from './screens/LogScreen.js'
import { ModeScreen } from './screens/ModeScreen.js'
import { LessonDetailScreen } from './screens/LessonDetailScreen.js'
import { ContentPacksScreen } from './screens/ContentPacksScreen.js'
import { WeakSpotsScreen } from './screens/WeakSpotsScreen.js'
import { PracticeScreen } from './screens/PracticeScreen.js'

export function buildRegistry(): ScreenRegistry {
  const registry = new ScreenRegistry()

  registry.register({
    id: 'dashboard',
    title: 'Dashboard',
    component: () => React.createElement(DashboardScreen),
    sidebar: true,
    category: 'main',
  })

  registry.register({
    id: 'plan',
    title: 'Plan',
    component: () => React.createElement(PlanScreen),
    sidebar: true,
    category: 'main',
  })

  registry.register({
    id: 'lessons',
    title: 'Lessons',
    component: () => React.createElement(LessonsScreen),
    sidebar: true,
    category: 'learning',
  })

  registry.register({
    id: 'stats',
    title: 'Stats',
    component: () => React.createElement(StatsScreen),
    sidebar: true,
    category: 'main',
  })

  registry.register({
    id: 'review',
    title: 'Review',
    component: () => React.createElement(ReviewScreen),
    sidebar: true,
    category: 'learning',
  })

  registry.register({
    id: 'speak',
    title: 'Speak',
    component: () => React.createElement(SpeakScreen),
    sidebar: true,
    category: 'learning',
  })

  registry.register({
    id: 'write',
    title: 'Write',
    component: () => React.createElement(WriteScreen),
    sidebar: true,
    category: 'learning',
  })

  registry.register({
    id: 'config',
    title: 'Config',
    component: () => React.createElement(ConfigScreen),
    sidebar: true,
    category: 'system',
  })

  registry.register({
    id: 'terminal',
    title: 'Terminal',
    component: () => React.createElement(TerminalScreen),
    sidebar: true,
    category: 'system',
  })

  registry.register({
    id: 'log',
    title: 'Log',
    component: () => React.createElement(LogScreen),
    sidebar: true,
    category: 'main',
  })

  registry.register({
    id: 'mode',
    title: 'Mode',
    component: () => React.createElement(ModeScreen),
    sidebar: true,
    category: 'system',
  })

  registry.register({
    id: 'content-packs',
    title: 'Content Packs',
    component: () => React.createElement(ContentPacksScreen),
    sidebar: true,
    category: 'main',
  })

  registry.register({
    id: 'weak-spots',
    title: 'Weak Spots',
    component: () => React.createElement(WeakSpotsScreen),
    sidebar: true,
    category: 'main',
  })

  registry.register({
    id: 'practice',
    title: 'Practice',
    component: () => React.createElement(PracticeScreen),
    sidebar: true,
    category: 'learning',
  })

  registry.register({
    id: 'lesson-detail',
    title: 'Lesson Detail',
    component: () => React.createElement(LessonDetailScreen),
    sidebar: false,
    category: 'learning',
  })

  return registry
}
