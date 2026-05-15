#!/usr/bin/env node
import 'dotenv/config'
import { program } from 'commander'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import { z } from 'zod'
import { registerCommands } from './commands/index.js'
import { getContentDir, getDataDir } from './core/storage/paths.js'
import { readJSON } from './core/storage/jsonStore.js'
import { defaultProfile, defaultProgress } from './core/storage/defaults.js'
import { ProfileSchema } from './core/schemas/profile.js'
import { ProgressSchema, StudySessionSchema, MistakeSchema } from './core/schemas/progress.js'
import { ConfigSchema } from './core/schemas/config.js'
import { initRegistry } from './core/content/registry.js'
import { loadPlan } from './core/planner/generate.js'
import { computeStreak } from './core/stats/metrics.js'
import { getWeeklyMinutes } from './core/stats/metrics.js'
import { getOutputDaysThisWeek } from './core/stats/metrics.js'
import { getWeeklySpeakingMinutes } from './core/stats/metrics.js'
import { getWeeklyWritingWords } from './core/stats/metrics.js'
import { getMistakePatterns } from './core/progress/mistakes.js'
import type { Profile } from './core/schemas/profile.js'
import type { Progress, StudySession, Mistake } from './core/schemas/progress.js'
import type { Config } from './core/schemas/config.js'
import type { DailyPlan } from './core/planner/schema.js'
import type { Lesson } from './core/content/schemas.js'

const DEFAULT_SESSIONS: StudySession[] = []
const DEFAULT_CONFIG: Config = {
  dailyGoalMinutes: 120,
  uiLanguage: 'en-ru-hints',
  ai: {
    enabled: true,
    baseUrl: 'https://opencode.ai/zen/go/v1',
    model: 'deepseek-v4-flash',
  },
  dataDir: '~/.english-os',
}

program
  .name('eng')
  .description('English OS 2.0 — terminal-driven English learning')
  .version('1.0.0')
  .option('--data-dir <path>', 'custom data directory path')
  .option('--no-color', 'disable colored output')
  .action(async () => {
    if (!program.opts().color) {
      chalk.level = 0
    }
    try {
      const rawDir = program.opts().dataDir
      const dataDir = getDataDir(rawDir)
      const contentDir = getContentDir(dataDir)

      const profilePath = join(dataDir, 'profile.json')
      let profile: Profile | null = null
      if (existsSync(profilePath)) {
        profile = await readJSON(profilePath, ProfileSchema, defaultProfile('Learner'))
      }

      const progressPath = join(dataDir, 'progress.json')
      let progress: Progress | null = null
      if (existsSync(progressPath)) {
        progress = await readJSON(progressPath, ProgressSchema, defaultProgress())
      }

      const sessions = await readJSON(
        join(dataDir, 'sessions.json'),
        z.array(StudySessionSchema),
        DEFAULT_SESSIONS,
      )

      const _config = await readJSON(
        join(dataDir, 'config.json'),
        ConfigSchema,
        DEFAULT_CONFIG,
      )
      const mistakes = await readJSON(
        join(dataDir, 'mistakes.json'),
        z.array(MistakeSchema),
        [],
      )
      const todayPlan: DailyPlan | null = await loadPlan(dataDir)
      const aiFeedback = await readJSON(
        join(dataDir, 'ai-feedback.json'),
        z.array(z.any()),
        [],
      )
      const registryData = initRegistry(contentDir)
      const lessons: Lesson[] = registryData.getAllLessons()

      // Dynamic import so Ink is only loaded when dashboard launches
      const { render } = await import('ink')
      const { TuiApp, buildRegistry } = await import('@app/tui')

      const registry = buildRegistry()

      const mistakesTyped = mistakes as unknown as Mistake[]
      const weeklyStats = {
        streak: computeStreak(sessions as any[]),
        weeklyMinutes: getWeeklyMinutes(sessions as any[]),
        outputDaysThisWeek: getOutputDaysThisWeek(sessions as any[]),
        weeklySpeakingMinutes: getWeeklySpeakingMinutes(sessions as any[]),
        weeklyWritingWords: getWeeklyWritingWords(sessions as any[]),
      }
      const mistakePatterns: Array<{ pattern: string; count: number; examples: string[] }> = getMistakePatterns(mistakesTyped).map(p => ({ pattern: p.pattern, count: p.count, examples: p.examples.map(m => m.original) }))

      const { waitUntilExit } = render(
        <TuiApp
          registry={registry}
          profile={profile}
          progress={progress}
          sessions={sessions}
          dataDir={dataDir}
          contentDir={contentDir}
          mistakes={mistakesTyped}
          config={_config as unknown as Record<string, unknown>}
          lessons={lessons}
          plan={todayPlan}
          aiFeedback={aiFeedback}
          weeklyStats={weeklyStats}
          mistakePatterns={mistakePatterns}
        />,
        { exitOnCtrlC: true, patchConsole: false },
      )

      await waitUntilExit()
    } catch (err) {
      console.error('Error:', err instanceof Error ? err.message : err)
      process.exit(1)
    }
  })

registerCommands(program)

program.addHelpText('after', `
Examples:
  ${chalk.green('eng')}                           Launch interactive dashboard
  ${chalk.green('eng start')}                     Show today's learning plan
  ${chalk.green('eng start --refresh')}           Regenerate today's plan
  ${chalk.green('eng lesson <topic>')}            Open a lesson by topic ID
  ${chalk.green('eng practice')}                  Show available practice tracks
  ${chalk.green('eng practice grammar')}          Start grammar practice
  ${chalk.green('eng speak')}                     Start speaking exercise
  ${chalk.green('eng write')}                     Start writing practice
  ${chalk.green('eng log --minutes 30')}          Log a 30-minute study session
  ${chalk.green('eng stats')}                     Show progress and statistics
  ${chalk.green('eng review')}                    Review due mistakes
  ${chalk.green('eng config')}                    View current settings
  ${chalk.green('eng content list')}              List installed content packs
  ${chalk.green('eng content available')}         List bundled packs you can install
  ${chalk.green('eng content install master-pack')} Install a bundled pack by ID
`)

program.parse()
