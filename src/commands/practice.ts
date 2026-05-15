import { Command } from 'commander'
import process from 'node:process'
import * as readline from 'node:readline'
import { join } from 'node:path'
import chalk from 'chalk'
import { z } from 'zod'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { initRegistry } from '../core/content/registry.js'
import {
  PracticeModeSchema,
  type PracticeMode,
  type Exercise,
} from '../core/content/schemas.js'
import { SkillTrackSchema, type SkillTrack } from '../core/schemas/common.js'
import { ProgressSchema, MistakeSchema, type Mistake } from '../core/schemas/progress.js'
import { recordExerciseAttempt } from '../core/progress/scoring.js'
import { createMistake } from '../core/progress/mistakes.js'
import {
  checkAnswer,
  countExercisesByMode,
  getExerciseDisplayPrompt,
  getExerciseEvaluationMode,
  getExerciseExpectedAnswers,
  getExerciseOptions,
  getExercisePracticeModes,
  recommendPracticeMode,
  scoreRound,
  selectExercisesForSession,
} from '../core/progress/exercises.js'

const SKILL_ORDER: SkillTrack[] = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const SESSION_SIZE = 5
const MistakesArraySchema = z.array(MistakeSchema)
const PROTOCOL_PREFIX = '@@ENG:PRACTICE:'

type ProtocolMode = 'plain' | 'tui'

interface ProtocolExercisePayload {
  number: number
  total: number
  type: string
  lessonId: string
  lessonTitle: string
  prompt: string
  inputMode: 'text' | 'multiple-choice' | 'self-check'
  evaluationMode: 'auto' | 'self-check'
  practiceMode: PracticeMode
  options: string[]
  expectedAnswers?: string[]
  sampleAnswer?: string
  selfCheckPrompt?: string
}

function protocolEvent(protocol: ProtocolMode, type: string, payload: unknown): void {
  if (protocol !== 'tui') {
    return
  }

  console.log(`${PROTOCOL_PREFIX}${type} ${JSON.stringify(payload)}`)
}

function inputModeForExercise(exercise: Exercise): 'text' | 'multiple-choice' | 'self-check' {
  if (getExerciseEvaluationMode(exercise) === 'self-check') {
    return 'self-check'
  }

  return exercise.type === 'multiple-choice' && getExerciseOptions(exercise).length > 0
    ? 'multiple-choice'
    : 'text'
}

function recommendedSelfCheckPrompt(exercise: Exercise): string {
  return exercise.selfCheckPrompt
    ?? exercise.explanation
    ?? 'Compare your response with the lesson idea, then mark the drill done or skip.'
}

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
    .option('--mode <mode>', 'Practice mode (fill_blank, choice, rewrite, translate, express)')
    .option('--count <number>', 'Number of exercises per session (default: 5, use "all" for all available)')
    .option('--protocol <protocol>', 'Output protocol (plain, tui)', 'plain')
    .action(async (track?: string, opts?: { count?: string; mode?: string; protocol?: string }) => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)
        const protocol = opts?.protocol === 'tui' ? 'tui' : 'plain'

        const registry = initRegistry(contentDir)
        if (registry.packCount === 0) {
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
            const lessons = registry.getLessonsByTrack(skill)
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

        let selectedMode: PracticeMode | undefined
        if (opts?.mode) {
          const parsedMode = PracticeModeSchema.safeParse(opts.mode.toLowerCase())
          if (!parsedMode.success) {
            console.error(chalk.red(`Invalid mode: "${opts.mode}"`))
            console.error(chalk.red('Valid modes: fill_blank, choice, rewrite, translate, express'))
            process.exit(1)
          }
          selectedMode = parsedMode.data
        }

        // Load lessons and exercises for the selected track
        const lessons = registry.getLessonsByTrack(track as SkillTrack)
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

        const exercisePool = allExercises.map(({ exercise }) => exercise)
        const modeCounts = countExercisesByMode(exercisePool)
        if (!selectedMode) {
          selectedMode = recommendPracticeMode(exercisePool) ?? undefined
        }

        if (!selectedMode) {
          console.log(chalk.yellow(`No quick practice modes available for "${track}".`))
          process.exit(0)
        }

        if ((modeCounts[selectedMode] ?? 0) === 0) {
          console.log(chalk.yellow(`No ${selectedMode} exercises available for "${track}".`))
          process.exit(0)
        }

        // Select exercises for this session
        const sessionSize = opts?.count
          ? opts.count.toLowerCase() === 'all'
            ? allExercises.length
            : Math.max(1, parseInt(opts.count, 10) || SESSION_SIZE)
          : SESSION_SIZE

        const session = selectExercisesForSession(allExercises, sessionSize, { mode: selectedMode })

        if (session.length === 0) {
          console.log(chalk.yellow(`No ${selectedMode} exercises available for "${track}".`))
          process.exit(0)
        }

        // Load current progress
        const progressPath = join(dataDir, 'progress.json')
        let progress = await readJSON(progressPath, ProgressSchema, defaultProgress())

        // Load mistakes
        const mistakesPath = join(dataDir, 'mistakes.json')
        const mistakes: Mistake[] = await readJSON(mistakesPath, MistakesArraySchema, [])

        console.log(chalk.bold(`Practice: ${track.charAt(0).toUpperCase() + track.slice(1)}`))
        console.log(chalk.dim(`Mode: ${selectedMode}`))
        console.log(chalk.dim(`${session.length} exercises`))
        console.log()
        protocolEvent(protocol, 'HEADER', {
          track,
          mode: selectedMode,
          count: session.length,
        })

        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout,
        })

        let correctCount = 0
        let streak = 0
        const startTime = Date.now()

        for (let i = 0; i < session.length; i++) {
          const { exercise, lessonId, lessonTitle } = session[i]
          const evaluationMode = getExerciseEvaluationMode(exercise)
          const inputMode = inputModeForExercise(exercise)
          const options = getExerciseOptions(exercise)
          const expectedAnswers = getExerciseExpectedAnswers(exercise)
          const exerciseMode = getExercisePracticeModes(exercise)[0] ?? selectedMode
          const displayPrompt = getExerciseDisplayPrompt(exercise)

          console.log(chalk.cyan(`Exercise ${i + 1}/${session.length}`))
          console.log(chalk.dim(`Type: ${exercise.type}  |  Lesson: ${lessonTitle}`))
          console.log()
          console.log(displayPrompt)
          console.log()

          // Show choices for multiple-choice
          if (options.length > 0) {
            options.forEach((choice, ci) => {
              console.log(`  ${String.fromCharCode(97 + ci)}) ${choice}`)
            })
            console.log()
          }

          protocolEvent(protocol, 'EXERCISE', {
            number: i + 1,
            total: session.length,
            type: exercise.type,
            lessonId,
            lessonTitle,
            prompt: displayPrompt,
            inputMode,
            evaluationMode,
            practiceMode: exerciseMode,
            options,
            expectedAnswers,
            sampleAnswer: exercise.sampleAnswer,
            selfCheckPrompt: exercise.selfCheckPrompt,
          } satisfies ProtocolExercisePayload)

          if (evaluationMode === 'self-check') {
            const answer = await askQuestion(rl, 'Self-check [d=done, s=skip]: ')
            const normalized = answer.trim().toLowerCase()
            const completed = normalized === 'd'
              || normalized === 'done'
              || normalized === 'y'
              || normalized === 'yes'
            const score = completed
              ? scoreRound(true, streak)
              : { delta: 0, reason: 'Self-check skipped' }

            if (completed) {
              streak++
              correctCount++
              console.log(chalk.green('✓ Completed.'))
            } else {
              streak = 0
              console.log(chalk.yellow('↺ Review and try again.'))
            }

            if (!completed && exercise.sampleAnswer) {
              const mistake = createMistake({
                track: track as SkillTrack,
                level: lessons[0]?.level ?? 'A2',
                original: '',
                correction: exercise.sampleAnswer,
                explanation: exercise.selfCheckPrompt ?? exercise.explanation ?? 'Self-check review',
                topicId: session[i].lessonId,
                patternTags: [track, exercise.type, selectedMode],
                severity: 'low',
              })
              mistakes.push(mistake)
            }

            if (exercise.sampleAnswer) {
              console.log(chalk.dim(`Sample answer: ${exercise.sampleAnswer}`))
            }
            if (recommendedSelfCheckPrompt(exercise)) {
              console.log(chalk.gray(recommendedSelfCheckPrompt(exercise)))
            }

            const delta = score.delta
            if (delta > 0) {
              console.log(chalk.green(`  Score +${delta}`))
            }

            protocolEvent(protocol, 'RESULT', {
              correct: completed,
              evaluationMode,
              sampleAnswer: exercise.sampleAnswer,
              explanation: recommendedSelfCheckPrompt(exercise),
              delta,
            })

            progress = recordExerciseAttempt(progress, completed, track as SkillTrack)
            console.log()
            continue
          }

          const answer = await askQuestion(rl, 'Your answer: ')
          const normalizedAnswer = inputMode === 'multiple-choice' && /^[a-z]$/i.test(answer.trim())
            ? options[answer.trim().toLowerCase().charCodeAt(0) - 97] ?? answer
            : answer
          const result = checkAnswer(exercise, normalizedAnswer)
          const score = scoreRound(result.correct, streak)

          if (result.correct) {
            streak++
            correctCount++
            console.log(chalk.green('✓ Correct!'))
          } else {
            streak = 0
            console.log(chalk.red('✗ Not quite.'))

            if (result.expected.length > 0) {
              const mistake = createMistake({
                track: track as SkillTrack,
                level: lessons[0]?.level ?? 'A2',
                original: normalizedAnswer,
                correction: result.expected[0],
                explanation: result.explanation ?? `Expected: ${result.expected.join(' or ')}`,
                topicId: session[i].lessonId,
                patternTags: [track, exercise.type, selectedMode],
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

          const delta = score.delta
          if (delta > 0) {
            console.log(chalk.green(`  Score +${delta}`))
          } else if (delta < 0) {
            console.log(chalk.red(`  Score ${delta}`))
          }

          protocolEvent(protocol, 'RESULT', {
            correct: result.correct,
            evaluationMode,
            expected: result.expected[0],
            explanation: result.explanation,
            delta,
          })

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
        protocolEvent(protocol, 'SUMMARY', {
          correct: correctCount,
          total: session.length,
          percent: Math.round((correctCount / session.length) * 100),
          timeMinutes: minutes,
          timeSeconds: seconds,
          mistakes: mistakes.length,
          score: progress.skillScores[track as SkillTrack],
          track,
          mode: selectedMode,
        })
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng practice')}                       Show available practice tracks
  ${chalk.green('eng practice grammar')}               Start grammar practice (5 exercises)
  ${chalk.green('eng practice grammar --mode rewrite')} Start rewrite practice
  ${chalk.green('eng practice grammar --count 10')}    Start grammar practice (10 exercises)
  ${chalk.green('eng practice grammar --count all')}   Start grammar practice (all available exercises)
`)
}
