import { Command } from 'commander'
import process from 'node:process'
import * as readline from 'node:readline'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProfile, defaultProgress, defaultConfig } from '../core/storage/defaults.js'
import { loadLessonsByTrack, findLessonById } from '../core/content/packs.js'
import { StudySessionSchema, ProgressSchema, MistakeSchema } from '../core/schemas/progress.js'
import type { StudySession, Mistake } from '../core/schemas/progress.js'
import { recordOutputCompletion, createScoreEvent, recordScoreEvent } from '../core/progress/scoring.js'
import { isAiAvailable } from '../core/ai/provider.js'
import { ConfigSchema } from '../core/schemas/config.js'
import { ProfileSchema } from '../core/schemas/profile.js'

const DEFAULT_PROMPTS = [
  'Write about your daily routine. What do you do every day?',
  'Describe your job or studies. What do you work on?',
  'Write about a recent project or task you completed.',
  'What are your goals for learning English? Why is it important to you?',
]

const SessionsSchema = z.array(StudySessionSchema)
const MistakesArraySchema = z.array(MistakeSchema)
const AiFeedbackArraySchema = z.array(z.any())

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function readMultiLine(): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    })
    const lines: string[] = []

    rl.on('line', (line) => {
      if (line.trim() === '') {
        rl.close()
      } else {
        lines.push(line)
      }
    })

    rl.on('close', () => {
      resolve(lines.join('\n'))
    })
  })
}

export function register(program: Command): void {
  program
    .command('write')
    .description('Start writing practice')
    .option('--topic <id>', 'Specific writing topic')
    .option('--level <level>', 'CEFR level filter')
    .option('--prompt <text>', 'Custom writing prompt (overrides topic)')
    .action(async (opts) => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)

        let learnerLevel = 'A2'
        const profilePath = join(dataDir, 'profile.json')
        if (existsSync(profilePath)) {
          try {
            const profile = await readJSON(profilePath, ProfileSchema, defaultProfile('Learner'))
            learnerLevel = profile.currentLevel
          } catch {
          }
        }

        let prompt: string
        let minWords: number | undefined

        if (opts.prompt) {
          prompt = opts.prompt
        } else if (opts.topic) {
          const found = findLessonById(contentDir, opts.topic)
          if (found) {
            const task = found.lesson.productionTask
            if (task && task.mode === 'writing') {
              prompt = task.prompt
              minWords = task.minWords
            } else {
              prompt = `Write about: ${found.lesson.title}`
            }
          } else {
            console.log(chalk.yellow(`Topic "${opts.topic}" not found in installed packs.`))
            prompt = DEFAULT_PROMPTS[Math.floor(Math.random() * DEFAULT_PROMPTS.length)]
          }
        } else {
          const writingLessons = loadLessonsByTrack(contentDir, 'writing')
          let candidates = writingLessons.filter((l) => l.productionTask?.mode === 'writing')

          if (opts.level) {
            const levelFilter = opts.level.toUpperCase()
            const filtered = candidates.filter((l) => l.level === levelFilter)
            if (filtered.length > 0) candidates = filtered
          }

          if (candidates.length > 0) {
            const chosen = candidates[Math.floor(Math.random() * candidates.length)]
            prompt = chosen.productionTask!.prompt
            minWords = chosen.productionTask!.minWords
          } else {
            prompt = DEFAULT_PROMPTS[Math.floor(Math.random() * DEFAULT_PROMPTS.length)]
          }
        }

        console.log(chalk.bold('Writing Practice'))
        console.log()
        console.log(chalk.cyan(prompt))
        console.log()

        if (minWords) {
          console.log(chalk.dim(`Minimum ${minWords} words recommended`))
          console.log()
        }

        console.log(chalk.gray('Write your response. When you\'re done, enter an empty line (press Enter twice) or Ctrl+D to finish.'))
        console.log()

        const text = await readMultiLine()
        const wordCount = countWords(text)

        if (wordCount === 0) {
          console.log(chalk.yellow('No text entered. Session cancelled.'))
          process.exit(0)
        }

        console.log()
        console.log(chalk.green(`Writing saved! (${wordCount} words)`))

        if (minWords && wordCount < minWords) {
          console.log(chalk.yellow(`Warning: below minimum of ${minWords} words`))
        }

        const sessionsPath = join(dataDir, 'sessions.json')
        const now = new Date().toISOString()
        const durationMinutes = Math.max(1, Math.round(wordCount / 20))

        const session: StudySession = {
          id: nanoid(),
          date: now,
          durationMinutes,
          tracks: ['writing'],
          lessonIds: opts.topic ? [opts.topic] : [],
          speakingMinutes: 0,
          writingWords: wordCount,
          mistakesCount: 0,
          outputDone: true,
          createdAt: now,
        }

        const progressPath = join(dataDir, 'progress.json')
        let progress = await readJSON(progressPath, ProgressSchema, defaultProgress())

        let aiUsed = false
        let aiAttempted = false

        try {
          const { getWritingFeedback } = await import('../core/ai/feedback.js')

          let aiConfigured = false
          try {
            const configPath = join(dataDir, 'config.json')
            const config = await readJSON(configPath, ConfigSchema, defaultConfig())
            aiConfigured = isAiAvailable(config.ai.enabled)
          } catch {
            aiConfigured = false
          }

          if (aiConfigured) {
            aiAttempted = true
            try {
              const result = await getWritingFeedback(text, learnerLevel, prompt)
              aiUsed = result.success

              if (aiUsed && result.feedback) {
                const fb = result.feedback

                console.log()
                console.log(chalk.bold('Writing Feedback'))
                if (fb.cefrEstimate) {
                  console.log(chalk.dim(`CEFR estimate: ${fb.cefrEstimate}`))
                }
                console.log()

                if (fb.correctedVersion) {
                  console.log(chalk.bold('Corrected version'))
                  console.log(fb.correctedVersion)
                  console.log()
                }

                if (fb.mainIssues && fb.mainIssues.length > 0) {
                  console.log(chalk.bold('Main issues'))
                  for (const issue of fb.mainIssues) {
                    console.log(`- ${issue}`)
                  }
                  console.log()
                }

                if (fb.vocabularyUpgrades && fb.vocabularyUpgrades.length > 0) {
                  console.log(chalk.bold('Vocabulary upgrade'))
                  for (const upgrade of fb.vocabularyUpgrades) {
                    console.log(upgrade)
                  }
                  console.log()
                }

                if (fb.nextTask) {
                  console.log(chalk.bold('Next task'))
                  console.log(fb.nextTask)
                  console.log()
                }

                try {
                  const aiFeedbackPath = join(dataDir, 'ai-feedback.json')
                  const existingFeedback = await readJSON(aiFeedbackPath, AiFeedbackArraySchema, [])
                  existingFeedback.push({
                    date: now,
                    prompt,
                    text,
                    feedback: fb,
                  })
                  await writeJSON(aiFeedbackPath, existingFeedback, AiFeedbackArraySchema)
                } catch {
                }

                if (result.mistakes && result.mistakes.length > 0) {
                  const mistakesPath = join(dataDir, 'mistakes.json')
                  const existingMistakes: Mistake[] = await readJSON(mistakesPath, MistakesArraySchema, [])
                  for (const m of result.mistakes) {
                    existingMistakes.push(m)
                  }
                  await writeJSON(mistakesPath, existingMistakes, MistakesArraySchema)
                  session.mistakesCount = result.mistakes.length
                }

                progress = recordOutputCompletion(progress, 'writing', 'writing')

              } else if (!result.success && result.error) {
                console.log()
                console.log(chalk.yellow(`AI feedback error: ${result.error}`))
              }

            } catch (aiErr) {
              console.log()
              console.log(chalk.yellow(`AI feedback error: ${aiErr instanceof Error ? aiErr.message : aiErr}`))
            }
          }
        } catch {
        }

        if (!aiUsed) {
          if (!aiAttempted) {
            console.log()
            console.log(chalk.dim('AI correction is not configured.'))
            console.log(chalk.dim('Set ENGLISH_OS_API_KEY to enable writing analysis.'))
          }
          console.log(chalk.dim('Your session has been saved.'))
          console.log()

          const event = createScoreEvent('writing', 2, 'Writing output completed (offline)', 'writing')
          progress = recordScoreEvent(progress, event)
        }

        const sessions: StudySession[] = await readJSON(sessionsPath, SessionsSchema, [])
        sessions.push(session)

        await writeJSON(progressPath, progress, ProgressSchema)
        await writeJSON(sessionsPath, sessions, SessionsSchema)

        console.log(`Writing score: ${progress.skillScores.writing}`)
        console.log()
        console.log('Session saved.')
        process.exit(0)

      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng write')}                    Start writing practice
  ${chalk.green('eng write --topic <id>')}       Use specific writing topic
  ${chalk.green('eng write --level B1')}         Filter by CEFR level
`)
}
