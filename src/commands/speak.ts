import { Command } from 'commander'
import process from 'node:process'
import * as readline from 'node:readline'
import { join } from 'node:path'
import { z } from 'zod'
import chalk from 'chalk'
import { nanoid } from 'nanoid'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { loadLessonsByTrack } from '../core/content/packs.js'
import type { Lesson } from '../core/content/schemas.js'
import { ProgressSchema, StudySessionSchema, type StudySession } from '../core/schemas/progress.js'
import { ConfigSchema } from '../core/schemas/config.js'
import { defaultConfig } from '../core/storage/defaults.js'
import { recordOutputCompletion } from '../core/progress/scoring.js'
import { isAiAvailable } from '../core/ai/provider.js'

const SessionsSchema = z.array(StudySessionSchema)
const DEFAULT_PROMPTS = [
  'Tell me about yourself. Describe your work, hobbies, or daily routine.',
  'Describe your last project or task at work. What did you do? What was difficult? What did you learn?',
  'What are your goals for learning English? Why is it important to you?',
  'Describe your favorite place. Where is it? What does it look like? Why do you like it?',
]

function selectRandomPrompt(): string {
  return DEFAULT_PROMPTS[Math.floor(Math.random() * DEFAULT_PROMPTS.length)]
}

function findSpeakingPrompt(lessons: Lesson[], topic?: string): { prompt: string; lessonId?: string; level?: string } {
  const speakingLessons = lessons.filter((l) => l.track === 'speaking')

  if (topic) {
    const found = speakingLessons.find((l) => l.id === topic || l.title.toLowerCase().includes(topic.toLowerCase()))
    if (found) {
      const promptText = found.productionTask?.mode === 'speaking' ? found.productionTask.prompt : found.explanation.english
      return { prompt: promptText, lessonId: found.id, level: found.level }
    }
  }

  if (speakingLessons.length > 0) {
    const selected = speakingLessons[Math.floor(Math.random() * speakingLessons.length)]
    const promptText = selected.productionTask?.mode === 'speaking' ? selected.productionTask.prompt : selected.explanation.english
    return { prompt: promptText, lessonId: selected.id, level: selected.level }
  }

  // Fallback: look for any lesson with a speaking productionTask
  const allWithSpeakingTask = lessons.filter((l) => l.productionTask?.mode === 'speaking')
  if (allWithSpeakingTask.length > 0) {
    const selected = allWithSpeakingTask[Math.floor(Math.random() * allWithSpeakingTask.length)]
    return { prompt: selected.productionTask!.prompt, lessonId: selected.id, level: selected.level }
  }

  return { prompt: selectRandomPrompt() }
}

function askQuestion(rl: readline.Interface, query: string): Promise<string> {
  return new Promise((resolve) => rl.question(query, resolve))
}

function readLines(rl: readline.Interface): Promise<string[]> {
  return new Promise((resolve) => {
    const lines: string[] = []
    rl.on('line', (line) => {
      if (line.trim() === '') {
        rl.close()
      } else {
        lines.push(line)
      }
    })
    rl.on('close', () => resolve(lines))
  })
}

export function register(program: Command): void {
  program
    .command('speak')
    .description('Start speaking transcript mode')
    .option('--topic <id>', 'Specific topic or lesson ID to speak about')
    .option('--level <level>', 'CEFR level filter (A2, B1, B2, C1, C2)')
    .option('--minutes <number>', 'Target speaking duration in minutes', '2')
    .action(async (opts) => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)

        let allLessons: Lesson[] = []
        const tracks: Array<'grammar' | 'vocabulary' | 'listening' | 'speaking' | 'writing'> = [
          'grammar', 'vocabulary', 'listening', 'speaking', 'writing',
        ]
        for (const track of tracks) {
          allLessons = allLessons.concat(loadLessonsByTrack(contentDir, track))
        }

        const { prompt: speakingPrompt, lessonId, level: promptLevel } = findSpeakingPrompt(allLessons, opts.topic)
        const targetMinutes = parseInt(opts.minutes, 10) || 2
        const level = opts.level || promptLevel || 'A2'

        console.log(chalk.bold('Speaking Exercise'))
        console.log()
        console.log('Prompt:')
        console.log(speakingPrompt)
        console.log()
        console.log(chalk.cyan(`Target: ${targetMinutes} minute${targetMinutes > 1 ? 's' : ''}`))
        console.log()

        const startRl = readline.createInterface({ input: process.stdin, output: process.stdout })
        await askQuestion(startRl, 'Press Enter when you are ready to start speaking.')
        startRl.close()

        const startTime = Date.now()
        console.log()
        console.log(chalk.cyan(`Speaking... target: ${targetMinutes} min. Press Enter when finished.`))

        const timerRl = readline.createInterface({ input: process.stdin, output: process.stdout })
        await askQuestion(timerRl, '')
        timerRl.close()

        const elapsedMs = Date.now() - startTime
        const elapsedSec = Math.round(elapsedMs / 1000)
        const elapsedMin = Math.floor(elapsedSec / 60)
        const elapsedSecRemainder = elapsedSec % 60
        console.log(chalk.dim(`Duration: ${elapsedMin}m ${elapsedSecRemainder}s`))

        console.log()
        console.log(chalk.bold('Transcript'))
        console.log('Paste or type what you said. Enter an empty line or Ctrl+D to finish.')
        console.log()

        const transcriptRl = readline.createInterface({ input: process.stdin, output: process.stdout })
        const lines = await readLines(transcriptRl)
        const transcript = lines.join('\n')

        if (!transcript.trim()) {
          console.log(chalk.red('No transcript entered. Session cancelled.'))
          process.exit(1)
        }

        console.log(chalk.dim(`Transcript: ${lines.length} line(s), ${transcript.split(/\s+/).length} words`))
        console.log()

        const now = new Date().toISOString()
        const session: StudySession = {
          id: nanoid(),
          date: now,
          durationMinutes: Math.max(1, elapsedMin),
          tracks: ['speaking'],
          lessonIds: lessonId ? [lessonId] : [],
          speakingMinutes: Math.max(1, elapsedMin),
          writingWords: 0,
          mistakesCount: 0,
          outputDone: true,
          notes: transcript.slice(0, 200),
          createdAt: now,
        }

        const sessionsPath = join(dataDir, 'sessions.json')
        const sessions: StudySession[] = await readJSON(sessionsPath, SessionsSchema, [] as StudySession[])
        sessions.push(session)
        await writeJSON(sessionsPath, sessions, SessionsSchema)

        const progressPath = join(dataDir, 'progress.json')
        const progress = await readJSON(progressPath, ProgressSchema, defaultProgress())
        const updatedProgress = recordOutputCompletion(progress, 'speaking', 'speaking')
        await writeJSON(progressPath, updatedProgress, ProgressSchema)

        const configPath = join(dataDir, 'config.json')
        let aiEnabledConfig = true
        try {
          const configRead = await readJSON(configPath, ConfigSchema, defaultConfig())
          aiEnabledConfig = configRead.ai.enabled !== false
        } catch {}
        const isAiConfigured = isAiAvailable(aiEnabledConfig)
        if (isAiConfigured) {
          try {
            const { getSpeakingFeedback } = await import('../core/ai/feedback.js')
            const result = await getSpeakingFeedback(transcript, level, speakingPrompt)

            if (result.success && result.feedback) {
              const fb = result.feedback
              console.log(chalk.bold('Speaking Feedback'))
              console.log()
              console.log(`  ${chalk.cyan('Fluency'.padEnd(14))}${fb.fluency}`)
              console.log(`  ${chalk.cyan('Grammar'.padEnd(14))}${fb.grammar}`)
              console.log(`  ${chalk.cyan('Vocabulary'.padEnd(14))}${fb.vocabulary}`)
              console.log(`  ${chalk.cyan('Clarity'.padEnd(14))}${fb.clarity}`)
              console.log()
              console.log(chalk.cyan('Strong point'))
              console.log(`  ${fb.strongPoint}`)
              console.log()

              if (fb.corrections.length > 0) {
                console.log(chalk.cyan('Corrections'))
                fb.corrections.forEach((c, i) => {
                  console.log(`  ${i + 1}. ${chalk.red(c.original)} ${chalk.green('→')} ${chalk.green(c.corrected)}`)
                  console.log(`     ${chalk.gray(c.explanation)}`)
                })
                console.log()
              }

              console.log(chalk.cyan('Next drill'))
              console.log(`  ${fb.nextDrill}`)
              console.log()

              const feedbackPath = join(dataDir, 'ai-feedback.json')
              const feedbackArray: unknown[] = await readJSON(feedbackPath, z.array(z.any()), [])
              feedbackArray.push({ type: 'speaking', feedback: fb, date: now, sessionId: session.id })
              await writeJSON(feedbackPath, feedbackArray, z.array(z.any()))

              if (result.mistakes && result.mistakes.length > 0) {
                const mistakesPath = join(dataDir, 'mistakes.json')
                const { MistakeSchema } = await import('../core/schemas/progress.js')
                const existingMistakes = await readJSON(mistakesPath, z.array(MistakeSchema), [])
                const allMistakes = [...existingMistakes, ...result.mistakes]
                await writeJSON(mistakesPath, allMistakes, z.array(MistakeSchema))

                session.mistakesCount = result.mistakes.length
                await writeJSON(sessionsPath, sessions, SessionsSchema)

                console.log(chalk.dim(`${result.mistakes.length} mistake(s) saved for review.`))
              }
            } else {
              console.log(chalk.yellow(`AI feedback note: ${result.error}`))
            }
          } catch {
            console.log(chalk.yellow('AI feedback unavailable. Your session has been saved.'))
          }
        } else {
          console.log(chalk.yellow('AI feedback is not configured.'))
          console.log(chalk.dim('Set ENGLISH_OS_API_KEY to enable speaking analysis.'))
          console.log(chalk.green('Your session has been saved.'))
        }

        console.log()
        console.log(chalk.green('✓ Speaking exercise complete!'))
        console.log(chalk.gray(`Session saved. Speaking score updated.`))
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng speak')}                    Start speaking exercise
  ${chalk.green('eng speak --topic <id>')}       Use specific topic
  ${chalk.green('eng speak --minutes 5')}        Set target duration
`)
}
