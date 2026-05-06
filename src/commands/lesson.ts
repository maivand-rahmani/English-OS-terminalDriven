import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { findLessonById, discoverPacks } from '../core/content/packs.js'

export function register(program: Command): void {
  program
    .command('lesson')
    .description('Open a lesson by topic ID')
    .argument('<topic>', 'Topic ID to study')
    .action((topic: string) => {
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
        console.error(`Installed packs have lessons. Run 'eng content list' to see available packs.`)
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

      console.log(chalk.cyan('Examples'))
      lesson.examples.forEach((example, i) => {
        console.log(`  ${i + 1}. ${example.english}`)
        if (example.note) {
          console.log(`     (${example.note})`)
        }
      })
      console.log()

      console.log(chalk.cyan('Checklist'))
      lesson.checklist.forEach((item) => {
        const required = item.required ? ' (required)' : ''
        console.log(`  [ ] ${item.label}${required}`)
      })
      console.log()

      const exerciseCount = lesson.exercises.length
      console.log(`${chalk.cyan('Exercises:')} ${exerciseCount} exercise${exerciseCount !== 1 ? 's' : ''}`)
      console.log(`Run 'eng practice ${lesson.track}' to start practicing.`)
      process.exit(0)
    })
}
