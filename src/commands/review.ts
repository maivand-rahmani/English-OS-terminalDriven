import { Command } from 'commander'
import process from 'node:process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import chalk from 'chalk'
import { z } from 'zod'
import { nanoid } from 'nanoid'

import { getDataDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { ProgressSchema, MistakeSchema, StudySessionSchema } from '../core/schemas/progress.js'
import { ReviewResultSchema } from '../core/review/schema.js'
import type { ReviewResult } from '../core/review/schema.js'
import { getDueItems, processReviewResult } from '../core/review/scheduler.js'
import { generateWeeklySummary, formatWeeklySummary } from '../core/review/summary.js'
import { recordReviewCompletion } from '../core/progress/scoring.js'

const SKILL_ORDER = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing'] as const

function askQuestion(query: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      rl.close()
      resolve(answer?.trim().toLowerCase() ?? '')
    })
    rl.on('close', () => {
      resolve('')
    })
  })
}

export function register(program: Command, _options?: { dataDir?: string }): void {
  program
    .command('review')
    .description('Review due mistakes and topics')
    .option('--interactive', 'Walk through due mistakes one by one')
    .option('--summary', 'Show weekly review summary only')
    .action(async (opts) => {
      try {
        const dataDir = getDataDir(program.opts().dataDir ?? _options?.dataDir)
        const profilePath = join(dataDir, 'profile.json')
        const progressPath = join(dataDir, 'progress.json')
        const mistakesPath = join(dataDir, 'mistakes.json')
        const sessionsPath = join(dataDir, 'sessions.json')
        const reviewsPath = join(dataDir, 'reviews.json')

        if (!existsSync(profilePath)) {
          console.log("No learner profile yet. Run 'eng start' to begin.")
          process.exit(0)
        }

        const progress = await readJSON(progressPath, ProgressSchema, defaultProgress())
        const mistakes = await readJSON(mistakesPath, z.array(MistakeSchema), [])
        const sessions = await readJSON(sessionsPath, z.array(StudySessionSchema), [])

        const due = getDueItems(mistakes)

        if (opts.summary) {
          const summary = generateWeeklySummary({ sessions, mistakes, progress })
          const formatted = await formatWeeklySummary(summary)
          console.log(formatted)
          process.exit(0)
        }

        if (opts.interactive) {
          if (due.dueCount === 0) {
            console.log(chalk.green('\nNo due mistakes! Great job!\n'))
            process.exit(0)
          }

          console.log(chalk.bold(`\nDue Mistakes (${due.dueCount})\n`))

          const resolvedIds: string[] = []
          const failedIds: string[] = []

          for (let i = 0; i < due.dueMistakes.length; i++) {
            const m = due.dueMistakes[i]
            console.log(chalk.bold(`${i + 1}. `))
            console.log(`  ${chalk.bold('Original:')}   ${chalk.red(m.original)}`)
            console.log(`  ${chalk.bold('Correction:')}  ${chalk.green(m.correction)}`)
            console.log(`  ${chalk.bold('Why:')}         ${chalk.gray(m.explanation)}`)
            console.log(`  ${chalk.dim(`Track: ${m.track}  |  Severity: ${m.severity}`)}`)
            console.log()

            let answer = ''
            while (true) {
              answer = await askQuestion(
                `  ${chalk.cyan('[R]')}emembered  ${chalk.yellow('[A]')}gain  ${chalk.gray('[Q]')}uit  `,
              )
              if (answer === 'r' || answer === 'remembered') {
                resolvedIds.push(m.id)
                break
              }
              if (answer === 'a' || answer === 'again') {
                failedIds.push(m.id)
                break
              }
              if (answer === 'q' || answer === 'quit' || !answer) break
              console.log(chalk.red('  Invalid input. Press [R], [A], or [Q].'))
            }

            if (answer === 'q' || answer === 'quit' || !answer) break
            console.log()
          }

          const updatedMistakes = processReviewResult(mistakes, resolvedIds, failedIds)
          const updatedProgress = recordReviewCompletion(progress, resolvedIds.length)

          await Promise.all([
            writeJSON(mistakesPath, updatedMistakes, z.array(MistakeSchema)),
            writeJSON(progressPath, updatedProgress, ProgressSchema),
          ])

          const reviewResult: ReviewResult = {
            id: nanoid(),
            date: new Date().toISOString(),
            resolvedMistakeIds: resolvedIds,
            failedMistakeIds: failedIds,
          }
          const existingReviews = await readJSON(reviewsPath, z.array(ReviewResultSchema), [])
          existingReviews.push(reviewResult)
          await writeJSON(reviewsPath, existingReviews, z.array(ReviewResultSchema))

          console.log()
          console.log(chalk.bold('Review Complete'))
          console.log()
          console.log(
            `  ${chalk.bold('Resolved:')} ${chalk.green(`${resolvedIds.length}/${due.dueCount}`)} mistakes`,
          )

          const delta = 2 * resolvedIds.length
          console.log(`  ${chalk.bold('Score:')} +${delta} to all tracks`)
          for (const skill of SKILL_ORDER) {
            const before = progress.skillScores[skill]
            const after = updatedProgress.skillScores[skill]
            console.log(`    ${skill}: ${before} ${chalk.green('→')} ${after}`)
          }

          console.log()
          if (resolvedIds.length >= due.dueCount) {
            console.log(chalk.green('  All mistakes resolved! Great work!'))
          } else {
            console.log(chalk.yellow('  Keep reviewing!'))
          }
          console.log()

          process.exit(0)
        }

        if (due.dueCount === 0) {
          console.log(chalk.green('\nNo due mistakes! Great job!\n'))
        } else {
          console.log(chalk.bold(`\nDue Mistakes (${due.dueCount})\n`))
          for (let i = 0; i < due.dueMistakes.length; i++) {
            const m = due.dueMistakes[i]
            console.log(chalk.bold(`${i + 1}. `))
            console.log(`  ${chalk.bold('Original:')}   ${chalk.red(m.original)}`)
            console.log(`  ${chalk.bold('Correction:')}  ${chalk.green(m.correction)}`)
            console.log(`  ${chalk.bold('Why:')}         ${chalk.gray(m.explanation)}`)
            console.log(`  ${chalk.dim(`Track: ${m.track}  |  Severity: ${m.severity}`)}`)
            console.log()
          }
          console.log(chalk.gray('  Use --interactive to review these mistakes.\n'))
        }

        const summary = generateWeeklySummary({ sessions, mistakes, progress })
        const formatted = await formatWeeklySummary(summary)
        console.log(formatted)

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng review')}             Show due mistakes
  ${chalk.green('eng review --interactive')} Walk through due mistakes interactively
  ${chalk.green('eng review --summary')}     Show weekly review summary only
`)
}
