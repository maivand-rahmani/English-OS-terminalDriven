import React from 'react'
import { describe, expect, it } from 'vitest'
import { render } from 'ink-testing-library'
import type { ProcessRunner, RunningProcess } from '@maivandrahmani/englishos-tui-framework'
import { TuiApp } from './TuiApp.js'
import { buildRegistry } from './registry.js'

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
      listening: 'B1' as const,
      speaking: 'B1' as const,
      writing: 'B1' as const,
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
    lessonChecklistState: {},
  }
}

function createRunner(): ProcessRunner {
  return {
    spawn: (): RunningProcess => ({
      sendStdin: () => {},
      kill: () => {},
      onStdout: () => () => {},
      onStderr: () => () => {},
      onExit: () => () => {},
    }),
  }
}

function createLessons() {
  return [
    {
      id: 'grammar-tenses',
      title: 'Verb Tenses Overview',
      level: 'B1' as const,
      track: 'grammar' as const,
      estimatedMinutes: 25,
      tags: ['grammar', 'tenses'],
      explanation: { english: 'Lesson explanation' },
      examples: [{ english: 'I have been there.' }],
      checklist: [{ id: 'c1', label: 'Understand usage', required: true }],
    },
    {
      id: 'vocab-daily',
      title: 'Everyday Vocabulary',
      level: 'A2' as const,
      track: 'vocabulary' as const,
      estimatedMinutes: 15,
      tags: ['vocabulary', 'daily'],
      explanation: { english: 'Routine words' },
      examples: [{ english: 'I wake up early.' }],
      checklist: [{ id: 'c1', label: 'Use 10 words', required: true }],
    },
  ]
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

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

describe('TuiApp lesson navigation', () => {
  it('opens the selected lesson instead of triggering sidebar navigation', async () => {
    const app = render(
      <TuiApp
        registry={buildRegistry()}
        defaultScreen="lessons"
        commandRunner={createRunner()}
        profile={createProfile()}
        progress={createProgress()}
        sessions={[]}
        mistakes={[]}
        plan={null}
        lessons={createLessons()}
        config={{}}
        aiFeedback={[]}
        weeklyStats={createWeeklyStats()}
        mistakePatterns={[]}
        dataDir=""
        contentDir=""
      />,
    )

    app.stdin.write('\u001B[B')
    await flush()
    app.stdin.write('\r')
    await flush()

    const frame = app.lastFrame() ?? ''
    expect(frame).toContain('Lesson Detail')
    expect(frame).toContain('Everyday Vocabulary')
  })
})
