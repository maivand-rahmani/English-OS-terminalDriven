import { Command } from 'commander'
import chalk from 'chalk'
import ora from 'ora'
import process from 'node:process'
import { nanoid } from 'nanoid'
import { join } from 'node:path'
import { z } from 'zod'
import { getDataDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { StudySessionSchema, type StudySession } from '../core/schemas/progress.js'
import { SkillTrackSchema, type SkillTrack } from '../core/schemas/common.js'

const SessionsSchema = z.array(StudySessionSchema)

export function register(program: Command, options?: { dataDir?: string }): void {
  program
    .command('log')
    .description('Record a study session manually')
    .option('--minutes <number>', 'Study duration in minutes')
    .option('--tracks <list>', 'Comma-separated skill tracks')
    .option('--speaking-minutes <number>', 'Speaking practice minutes', '0')
    .option('--writing-words <number>', 'Words written', '0')
    .option('--mistakes <number>', 'Number of mistakes', '0')
    .option('--notes <string>', 'Session notes')
    .option('--lesson-ids <list>', 'Comma-separated lesson IDs')
    .action(async (opts) => {
      const dataDirOpt = program.opts()['dataDir'] ?? options?.dataDir
      const dataDir = getDataDir(dataDirOpt)
      const sessionsPath = join(dataDir, 'sessions.json')

      if (opts.minutes === undefined) {
        console.error(chalk.red('Error: --minutes is required'))
        process.exit(1)
      }

      if (opts.tracks === undefined) {
        console.error(chalk.red('Error: --tracks is required'))
        process.exit(1)
      }

      const minutes = parseInt(opts.minutes, 10)
      if (isNaN(minutes) || minutes <= 0) {
        console.error(chalk.red('Error: --minutes must be a positive integer'))
        process.exit(1)
      }

      const rawTracks = opts.tracks.split(',').map((t: string) => t.trim().toLowerCase())
      const invalidTracks = rawTracks.filter((t: string) => !SkillTrackSchema.safeParse(t).success)
      if (invalidTracks.length > 0) {
        console.error(chalk.red(`Error: invalid track(s): ${invalidTracks.join(', ')}`))
        console.error(chalk.red(`Valid tracks: grammar, vocabulary, listening, speaking, writing`))
        process.exit(1)
      }
      const tracks = rawTracks as SkillTrack[]

      const speakingMinutes = parseInt(opts.speakingMinutes, 10) || 0
      const writingWords = parseInt(opts.writingWords, 10) || 0
      const mistakesCount = parseInt(opts.mistakes, 10) || 0
      const notes = opts.notes || undefined
      const lessonIds = opts.lessonIds
        ? opts.lessonIds.split(',').map((s: string) => s.trim()).filter(Boolean)
        : []

      const now = new Date().toISOString()

      const session: StudySession = {
        id: nanoid(),
        date: now,
        durationMinutes: minutes,
        tracks,
        lessonIds,
        speakingMinutes,
        writingWords,
        mistakesCount,
        outputDone: speakingMinutes > 0 || writingWords > 0,
        notes,
        createdAt: now,
      }

      const sessions: StudySession[] = await readJSON(sessionsPath, SessionsSchema, [])

      sessions.push(session)

      const spinner = ora('Saving session...').start()
      await writeJSON(sessionsPath, sessions, SessionsSchema)
      spinner.succeed('Session logged')
      console.log()
      console.log(`  ${chalk.cyan('Duration:')} ${chalk.white(`${minutes} minutes`)}`)
      console.log(`  ${chalk.cyan('Tracks:')}   ${chalk.white(tracks.join(', '))}`)
      console.log(`  ${chalk.cyan('Output:')}   ${chalk.white(session.outputDone ? 'yes' : 'no')}`)
      process.exit(0)
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng log --minutes 30 --tracks grammar')}              Log 30 minutes of grammar study
  ${chalk.green('eng log --minutes 60 --tracks grammar,speaking')}     Log 60 minutes with multiple tracks
  ${chalk.green('eng log --minutes 45 --tracks writing --writing-words 200')}  Log writing session with word count
`)
}
