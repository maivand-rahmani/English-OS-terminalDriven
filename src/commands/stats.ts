import { Command } from 'commander'
import process from 'node:process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import { z } from 'zod'
import { getDataDir } from '../core/storage/paths.js'
import { readJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { ProgressSchema, StudySessionSchema, MistakeSchema } from '../core/schemas/progress.js'
import { scoreToCefr } from '../core/progress/levels.js'
import { findWeakestSkill } from '../core/progress/weakSpots.js'
import {
  computeStreak,
  getWeeklyMinutes,
  getOutputDaysThisWeek,
  getWeeklySpeakingMinutes,
  getWeeklyWritingWords,
  getInProgressTopics,
  getTopWeakTopics,
  getRecommendedAction,
} from '../core/stats/metrics.js'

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

        const mistakes = await readJSON(
          join(resolvedDataDir, 'mistakes.json'),
          z.array(MistakeSchema),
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

        const inProgressTopics = getInProgressTopics(sessions, progress.completedTopics)
        console.log(chalk.bold('Topics'))
        console.log()
        console.log(
          `${chalk.blue('Completed:')} ${chalk.white(String(progress.completedTopics.length))}   ${chalk.blue('In progress:')} ${chalk.white(String(inProgressTopics.length))}`,
        )
        console.log()

        const weeklyMinutes = getWeeklyMinutes(sessions)
        const outputDays = getOutputDaysThisWeek(sessions)
        const speakingMinutes = getWeeklySpeakingMinutes(sessions)
        const writingWords = getWeeklyWritingWords(sessions)

        console.log(chalk.bold('This week'))
        console.log()
        console.log(
          `${chalk.blue('Minutes:')} ${chalk.white(String(weeklyMinutes))}   ${chalk.blue('Output days:')} ${chalk.white(`${outputDays}/7`)}`,
        )
        console.log(
          `${chalk.blue('Speaking:')} ${chalk.white(`${speakingMinutes} min`)}   ${chalk.blue('Writing:')} ${chalk.white(`${writingWords} words`)}`,
        )
        console.log()

        const streak = computeStreak(sessions)
        console.log(chalk.bold('Streak'))
        console.log()
        console.log(chalk.white(`${streak} ${streak === 1 ? 'day' : 'days'}`))
        console.log()

        console.log(chalk.bold('Weak topics'))
        console.log()
        const topWeak = getTopWeakTopics(mistakes, 3)
        if (topWeak.length === 0) {
          console.log(chalk.gray('No recurring mistakes yet.'))
        } else {
          for (const { pattern, count } of topWeak) {
            console.log(
              `${chalk.white(pattern)}: ${chalk.white(String(count))} ${count === 1 ? 'mistake' : 'mistakes'}`,
            )
          }
        }
        console.log()

        const weakest = findWeakestSkill(progress.skillScores)
        const dueMistakesCount = mistakes.filter((m) => !m.resolved).length
        const todayStr = new Date().toISOString().slice(0, 10)
        const outputDoneToday = sessions.some(
          (s) => s.date.slice(0, 10) === todayStr && s.outputDone,
        )

        const { suggestion } = getRecommendedAction({
          weakestSkill: weakest.skill,
          skillScore: weakest.score,
          dueMistakesCount,
          outputDoneToday,
          inProgressTopics,
        })

        console.log(chalk.bold('Next action'))
        console.log()
        console.log(chalk.white(suggestion))

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng stats')}          Show progress and statistics
`)
}
