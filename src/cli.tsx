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
import { ProgressSchema, StudySessionSchema } from './core/schemas/progress.js'
import { ConfigSchema } from './core/schemas/config.js'
import type { Profile } from './core/schemas/profile.js'
import type { Progress, StudySession } from './core/schemas/progress.js'

const DEFAULT_SESSIONS: StudySession[] = []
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

      // Dynamic import so Ink is only loaded when dashboard launches
      const { render } = await import('ink')
      const { TuiApp } = await import('./tui/App.js')

      const { waitUntilExit } = render(
        <TuiApp
          profile={profile}
          progress={progress}
          sessions={sessions}
          dataDir={dataDir}
          contentDir={contentDir}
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
`)

program.parse()
