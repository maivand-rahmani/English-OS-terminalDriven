import { Command } from 'commander'
import process from 'node:process'
import * as readline from 'node:readline'
import { join } from 'node:path'
import chalk from 'chalk'
import { z } from 'zod'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { discoverPacks } from '../core/content/packs.js'
import { loadLessonsByTrack } from '../core/content/packs.js'
import { SkillTrackSchema, type SkillTrack } from '../core/schemas/common.js'
import { ProgressSchema, MistakeSchema, type Mistake } from '../core/schemas/progress.js'
import { recordExerciseAttempt } from '../core/progress/scoring.js'
import { createMistake } from '../core/progress/mistakes.js'
import { checkAnswer, scoreRound, selectExercisesForSession } from '../core/progress/exercises.js'

const SKILL_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const SESSION_SIZE = 5
const MistakesArraySchema = z.array(MistakeSchema)

function askQuestion(rl: readline.Interface, query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, resolve)
  })
}

export function register(program: Command): void {
  program
    .command('practice')
    .description('Start practice mode for a skill track')
    .argument('[track]', 'Skill track to practice (grammar, vocabulary, listening, speaking, writing)')
    .action(async (track?: string) => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)

        const packs = discoverPacks(contentDir)
        if (packs.length === 0) {
          console.log(chalk.red('No lesson packs installed. Import one with \'eng content import <path>\''))
          process.exit(1)
        }

        // Validate track argument
        if (track) {
          const parsed = SkillTrackSchema.safeParse(track.toLowerCase())
          if (!parsed.success) {
            console.error(chalk.red(`Invalid track: "${track}"`))
            console.error(chalk.red(`Valid tracks: ${SKILL_ORDER.join(', ')}`))
            process.exit(1)
          }
          track = parsed.data
        }

        // If no track specified, show available tracks
        if (!track) {
          console.log(chalk.bold('Available practice tracks'))
          console.log()

          for (const skill of SKILL_ORDER) {
            const lessons = loadLessonsByTrack(contentDir, skill)
            const exerciseCount = lessons.reduce((sum, l) => sum + l.exercises.length, 0)
            const lessonCount = lessons.length
            if (exerciseCount > 0 || lessonCount > 0) {
              console.log(`  ${chalk.cyan(skill.padEnd(12))} ${lessonCount} lessons, ${exerciseCount} exercises`)
            } else {
              console.log(`  ${chalk.dim(skill.padEnd(12))} no exercises available`)
            }
          }

          console.log()
          console.log('Run with a track name to start:')
          console.log(`  eng practice grammar`)
          process.exit(0)
        }

        // Load lessons and exercises for the selected track
        const lessons = loadLessonsByTrack(contentDir, track)
        if (lessons.length === 0) {
          console.log(chalk.red(`No lessons found for track "${track}".`))
          console.log(`Make sure you have content packs installed with '${track}' lessons.`)
          process.exit(1)
        }

        const allExercises = lessons.flatMap((lesson) =>
          lesson.exercises.map((ex) => ({
            exercise: ex,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
          })),
        )

        if (allExercises.length === 0) {
          console.log(chalk.yellow(`No exercises available for "${track}".`))
          process.exit(0)
        }

        // Select exercises for this session
        const session = selectExercisesForSession(allExercises, SESSION_SIZE)

        // Load current progress
        const progressPath = join(dataDir, 'progress.json')
        let progress = await readJSON(progressPath, ProgressSchema, defaultProgress())

        // Load mistakes
        const mistakesPath = join(dataDir, 'mistakes.json')
        const mistakes: Mistake[] = await readJSON(mistakesPath, MistakesArraySchema, [])

        console.log(chalk.bold(`Practice: ${track.charAt(0).toUpperCase() + track.slice(1)}`))
        console.log(chalk.dim(`${session.length} exercises`))
        console.log()

        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout,
        })

        let correctCount = 0
        let streak = 0
        const startTime = Date.now()

        for (let i = 0; i < session.length; i++) {
          const { exercise, lessonTitle } = session[i]

          console.log(chalk.cyan(`Exercise ${i + 1}/${session.length}`))
          console.log(chalk.dim(`Type: ${exercise.type}  |  Lesson: ${lessonTitle}`))
          console.log()
          console.log(exercise.prompt)
          console.log()

          // Show choices for multiple-choice
          if (exercise.type === 'multiple-choice' && Array.isArray(exercise.answer)) {
            exercise.answer.forEach((choice, ci) => {
              console.log(`  ${String.fromCharCode(97 + ci)}) ${choice}`)
            })
            console.log()
          }

          const answer = await askQuestion(rl, 'Your answer: ')

          const result = checkAnswer(exercise, answer)
          const score = scoreRound(result.correct, streak)

          if (result.correct) {
            streak++
            correctCount++
            console.log(chalk.green('✓ Correct!'))
          } else {
            streak = 0
            console.log(chalk.red('✗ Not quite.'))

            // Record as mistake if we have expected answers
            if (result.expected.length > 0) {
              const mistake = createMistake({
                track: track as SkillTrack,
                level: lessons[0]?.level ?? 'A2',
                original: answer,
                correction: result.expected[0],
                explanation: result.explanation ?? `Expected: ${result.expected.join(' or ')}`,
                topicId: session[i].lessonId,
                patternTags: [track, exercise.type],
                severity: 'low',
              })
              mistakes.push(mistake)
            }
          }

          if (result.expected.length > 0) {
            console.log(chalk.dim(`Expected: ${result.expected[0]}`))
          }
          if (result.explanation) {
            console.log(chalk.gray(result.explanation))
          }

          // Score change
          const delta = score.delta
          if (delta > 0) {
            console.log(chalk.green(`  Score +${delta}`))
          } else if (delta < 0) {
            console.log(chalk.red(`  Score ${delta}`))
          }

          // Record exercise attempt
          progress = recordExerciseAttempt(progress, result.correct, track as SkillTrack)
          console.log()
        }

        rl.close()

        // Save progress and mistakes
        await writeJSON(progressPath, progress, ProgressSchema)
        await writeJSON(mistakesPath, mistakes, MistakesArraySchema)

        const elapsed = Math.round((Date.now() - startTime) / 1000)
        const minutes = Math.floor(elapsed / 60)
        const seconds = elapsed % 60

        console.log(chalk.bold('Session complete!'))
        console.log()
        console.log(`  ${chalk.cyan('Correct:')}  ${correctCount}/${session.length} (${Math.round((correctCount / session.length) * 100)}%)`)
        console.log(`  ${chalk.cyan('Time:')}    ${minutes}m ${seconds}s`)
        if (mistakes.length > 0) {
          console.log(`  ${chalk.cyan('Mistakes:')} ${mistakes.length} tracked`)
        }
        console.log()

        const trackLabel = track.charAt(0).toUpperCase() + track.slice(1)
        console.log(`${trackLabel} score: ${progress.skillScores[track as SkillTrack]}`)
        console.log()
        console.log('Next: study a lesson or practice another track.')
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng practice')}          Show available practice tracks
  ${chalk.green('eng practice grammar')}  Start grammar practice
`)
}
