import { Command } from 'commander'
import process from 'node:process'
import { join } from 'node:path'
import { readdirSync, existsSync } from 'node:fs'
import { Dirent } from 'node:fs'
import chalk from 'chalk'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { defaultProgress } from '../core/storage/defaults.js'
import { findLessonById, discoverPacks } from '../core/content/packs.js'
import { ProgressSchema } from '../core/schemas/progress.js'
import { recordLessonCompletion } from '../core/progress/scoring.js'

export function register(program: Command): void {
  program
    .command('lesson')
    .description('Open a lesson by topic ID')
    .argument('<topic>', 'Topic ID to study')
    .option('--done', 'Mark this lesson as completed')
    .action(async (topic: string, opts: { done?: boolean }) => {
      try {
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)

        const packs = discoverPacks(contentDir)
        if (packs.length === 0) {
          console.log(chalk.red('No lesson packs installed. Import one with \'eng content import <path>\''))
          process.exit(1)
        }

        const result = findLessonById(contentDir, topic)
        if (!result) {
          console.error(chalk.red(`Lesson not found: ${topic}`))
          console.error()

          // Suggest similar lessons
          const allLessons: Array<{ id: string; title: string; level: string; track: string }> = []
          for (const p of packs) {
            const packDir = join(contentDir, p.packId)
            const tracksDir = join(packDir, 'lessons')
            if (!existsSync(tracksDir)) continue
            const trackDirs = readdirSync(tracksDir, { withFileTypes: true })
              .filter((d: Dirent) => d.isDirectory())
              .map((d: Dirent) => d.name)
            for (const track of trackDirs) {
              const lessonFiles = readdirSync(join(tracksDir, track))
                .filter((f: string) => f.endsWith('.json'))
              for (const file of lessonFiles) {
                const lessonId = file.replace('.json', '')
                allLessons.push({ id: lessonId, title: lessonId, level: p.levels[0] ?? '', track })
              }
            }
          }

          const suggestions = allLessons.filter((l) =>
            l.id.toLowerCase().includes(topic.toLowerCase()) ||
            l.title.toLowerCase().includes(topic.toLowerCase()),
          ).slice(0, 5)

          if (suggestions.length > 0) {
            console.log(chalk.cyan('Did you mean?'))
            for (const s of suggestions) {
              console.log(`  ${chalk.white(s.id)} ${chalk.gray(`(${s.level}, ${s.track})`)}`)
            }
            console.log()
          }

          console.log(`Run 'eng content list' to see all available lessons.`)
          process.exit(1)
        }

        const { lesson } = result

        console.log(chalk.bold(lesson.title))
        console.log()
        console.log(`${chalk.cyan('Level:')} ${lesson.level} ${chalk.cyan('| Track:')} ${lesson.track} ${chalk.cyan('| Est:')} ${lesson.estimatedMinutes} min`)

        if (lesson.explanation.russianHint) {
          console.log(chalk.gray(lesson.explanation.russianHint))
        }
        console.log()

        if (lesson.explanation.english) {
          console.log(lesson.explanation.english)
          console.log()
        }

        // Examples
        console.log(chalk.cyan('Examples'))
        lesson.examples.forEach((example, i) => {
          console.log(`  ${i + 1}. ${example.english}`)
          if (example.note) {
            console.log(`     (${example.note})`)
          }
        })
        console.log()

        // Checklist
        console.log(chalk.cyan('Checklist'))
        lesson.checklist.forEach((item) => {
          const required = item.required ? ' (required)' : ''
          console.log(`  [ ] ${item.label}${required}`)
        })
        console.log()

        // Exercises
        const exerciseCount = lesson.exercises.length
        if (exerciseCount > 0) {
          console.log(chalk.cyan('Exercises'))
          lesson.exercises.forEach((ex, i) => {
            const typeLabel = chalk.gray(`[${ex.type}]`)
            console.log(`  ${i + 1}. ${typeLabel} ${ex.prompt}`)
          })
          console.log()
          console.log(`Run 'eng practice ${lesson.track}' to start practicing.`)
          console.log()
        }

        // Handle --done flag
        if (opts.done) {
          const progressPath = join(dataDir, 'progress.json')
          const progress = await readJSON(progressPath, ProgressSchema, defaultProgress())

          const updated = recordLessonCompletion(progress, lesson.id, lesson.track)
          await writeJSON(progressPath, updated, ProgressSchema)

          const track = lesson.track.charAt(0).toUpperCase() + lesson.track.slice(1)
          console.log(chalk.green(`✓ Lesson marked as complete!`))
          console.log(chalk.green(`  ${track} score: ${progress.skillScores[lesson.track]} → ${updated.skillScores[lesson.track]}`))
          console.log()
        }

        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng lesson <topic>')}      Open a lesson by topic ID
  ${chalk.green('eng lesson <topic> --done')} Mark lesson as completed
`)
}
