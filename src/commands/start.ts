import { Command } from 'commander'
import process from 'node:process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import { z } from 'zod'
import { format } from 'date-fns'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProfile, defaultProgress } from '../core/storage/defaults.js'
import { ProfileSchema } from '../core/schemas/profile.js'
import type { Profile } from '../core/schemas/profile.js'
import { ProgressSchema, StudySessionSchema, MistakeSchema } from '../core/schemas/progress.js'
import { findWeakestSkill } from '../core/progress/weakSpots.js'
import { overallLevel } from '../core/progress/levels.js'
import { generateAdaptivePlan, savePlan, loadPlan } from '../core/planner/generate.js'
import { initRegistry } from '../core/content/registry.js'
import { hasConceptRegistry, getConceptRegistry } from '../core/content/conceptRegistry.js'
import { hasCompetencyRegistry, getCompetencyRegistry } from '../core/content/competencyRegistry.js'
import { hasMasteryRegistry, getMasteryRegistry } from '../core/content/masteryRegistry.js'
import { LessonConceptIndexer, hasLessonConceptIndexer, getLessonConceptIndexer } from '../core/content/conceptIndexer.js'

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatTaskBadge(type: string): string {
  switch (type) {
    case 'review':
      return chalk.yellow('[REVIEW]')
    case 'lesson':
      return chalk.cyan('[LESSON]')
    case 'output':
      return chalk.green('[OUTPUT]')
    default:
      return `[${type.toUpperCase()}]`
  }
}

export function register(program: Command, options?: { dataDir?: string }): void {
  program
    .command('start')
    .description("Show or create today's learning plan")
    .option('--json', 'Output plan as JSON')
    .option('--refresh', 'Force regenerate the plan')
    .action(async (opts) => {
      try {
        const resolvedDataDir = getDataDir(program.opts().dataDir ?? options?.dataDir)
        const profilePath = join(resolvedDataDir, 'profile.json')
        const contentDir = getContentDir(resolvedDataDir)

        let profile: Profile
        if (existsSync(profilePath)) {
          profile = await readJSON(profilePath, ProfileSchema, defaultProfile('Learner'))
        } else {
          profile = defaultProfile('Learner')
          await writeJSON(profilePath, profile, ProfileSchema)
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

        let plan = opts.refresh ? null : await loadPlan(resolvedDataDir)
        let hasNoContent = false

        if (!plan) {
          const registry = initRegistry(contentDir)
          const allLessons = registry.getAllLessons()
          hasNoContent = allLessons.length === 0

          const indexer = new LessonConceptIndexer()
          indexer.build(allLessons, hasConceptRegistry() ? getConceptRegistry() : undefined)

          plan = generateAdaptivePlan(
            { profile, progress, sessions, mistakes, lessons: allLessons },
            {
              conceptReg: hasConceptRegistry() ? getConceptRegistry() : undefined,
              competencyReg: hasCompetencyRegistry() ? getCompetencyRegistry() : undefined,
              masteryReg: hasMasteryRegistry() ? getMasteryRegistry() : undefined,
              indexer: hasLessonConceptIndexer() ? getLessonConceptIndexer() : indexer,
            },
          )
          await savePlan(resolvedDataDir, plan)
        }

        if (opts.json) {
          console.log(JSON.stringify(plan))
          process.exit(0)
        }

        const weakest = findWeakestSkill(progress.skillScores)
        const level = overallLevel(progress.skillScores)

        console.log(chalk.bold(`Today's Plan — ${format(new Date(), 'EEE, MMM d')}`))
        console.log()

        if (hasNoContent) {
          console.log(chalk.yellow('No content packs installed.'))
          console.log(chalk.yellow("Run 'eng content available' to see bundled packs, then 'eng content install master-pack'."))
          console.log()
        }

        console.log(`Level: ${level}  |  Weakest: ${capitalize(weakest.skill)}  |  Goal: ${profile.dailyGoalMinutes} min`)
        console.log()

        plan.tasks.forEach((task, i) => {
          console.log(
            `${i + 1}. ${formatTaskBadge(task.type)}  ${task.description}${chalk.dim(`  ${task.estimatedMinutes} min`)}`,
          )
        })
        console.log()
        console.log(chalk.dim(`Total: ~${plan.estimatedMinutes} min`))

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng start')}          Show today's learning plan
  ${chalk.green('eng start --refresh')} Force regenerate the plan
`)
}
