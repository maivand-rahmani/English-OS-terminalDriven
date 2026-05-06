import { Command } from 'commander'
import process from 'node:process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import { z } from 'zod'
import { getDataDir } from '../core/storage/paths.js'
import { readJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { ProgressSchema, StudySessionSchema } from '../core/schemas/progress.js'
import { scoreToCefr } from '../core/progress/levels.js'
import { findWeakestSkill } from '../core/progress/weakSpots.js'

const SKILL_ORDER = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function renderSkillBar(score: number): string {
  const filled = Math.floor(score / 10)
  const empty = 10 - filled
  const bar = '█'.repeat(filled) + '░'.repeat(empty)

  if (score >= 70) return chalk.green(bar)
  if (score >= 40) return chalk.yellow(bar)
  return chalk.red(bar)
}

export function register(program: Command, options?: { dataDir?: string }): void {
  program
    .command('stats')
    .description('Show your progress and stats')
    .action(async () => {
      try {
        const resolvedDataDir = getDataDir(program.opts().dataDir ?? options?.dataDir)

        if (!existsSync(join(resolvedDataDir, 'profile.json'))) {
          console.log("No learner profile yet. Run 'eng start' to begin.")
          process.exit(0)
        }

        const progress = await readJSON(
          join(resolvedDataDir, 'progress.json'),
          ProgressSchema,
          defaultProgress(),
        )

        const sessions = await readJSON(
          join(resolvedDataDir, 'sessions.json'),
          z.array(StudySessionSchema),
          [],
        )

        console.log(chalk.bold('Progress'))
        console.log()

        for (const skill of SKILL_ORDER) {
          const score = progress.skillScores[skill] ?? 0
          const level = scoreToCefr(score)
          const bar = renderSkillBar(score)
          const label = capitalize(skill)

          console.log(`${label.padEnd(12)} ${level.padEnd(3)} ${String(score).padStart(3)}  ${bar}`)
        }

        console.log()

        const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0)
        const totalSessions = sessions.length

        console.log(chalk.bold('This week'))
        console.log()
        console.log(`Total sessions: ${totalSessions}`)
        console.log(`Total minutes: ${totalMinutes}`)
        console.log()

        const weakest = findWeakestSkill(progress.skillScores)
        console.log(chalk.bold('Weak spot'))
        console.log()
        console.log(`${capitalize(weakest.skill)} (${weakest.score})`)
        console.log()

        console.log(chalk.bold('Next'))
        console.log()
        console.log('Practice grammar to improve your scores.')

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
}
