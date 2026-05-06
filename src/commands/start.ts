import { Command } from 'commander'
import process from 'node:process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import { format } from 'date-fns'
import { getDataDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProfile, defaultProgress } from '../core/storage/defaults.js'
import { ProfileSchema } from '../core/schemas/profile.js'
import type { Profile } from '../core/schemas/profile.js'
import { ProgressSchema } from '../core/schemas/progress.js'
import { findWeakestSkill } from '../core/progress/weakSpots.js'
import { overallLevel } from '../core/progress/levels.js'

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function register(program: Command, options?: { dataDir?: string }): void {
  program
    .command('start')
    .description("Show or create today's learning plan")
    .action(async () => {
      try {
        const resolvedDataDir = getDataDir(program.opts().dataDir ?? options?.dataDir)
        const profilePath = join(resolvedDataDir, 'profile.json')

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

        const level = overallLevel(progress.skillScores)
        const weakest = findWeakestSkill(progress.skillScores)
        const completedTopicsCount = progress.completedTopics.length

        console.log(chalk.bold("Today's Plan"))
        console.log()
        console.log(format(new Date(), 'EEE, MMM d'))
        console.log()
        console.log(`Level: ${level}`)
        console.log(`Weakest track: ${capitalize(weakest.skill)}`)
        console.log(`Completed topics: ${completedTopicsCount}`)
        console.log()
        console.log("Today's tasks:")
        console.log(`1. Practice your weakest skill: ${capitalize(weakest.skill)}`)
        console.log('2. Study a lesson')
        console.log('3. Produce output (speaking or writing)')
        console.log('4. Log your session')
        console.log()
        console.log('Estimated time: 60 min')
        console.log('Output required today!')

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
}
