import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { generateLessonTemplate, previewLesson, saveLessonFile, saveLessonAsMarkdown } from '../core/authoring/lessonGenerator.js'
import { validateContentQuality } from '../core/authoring/qualityValidator.js'
import { scorePack } from '../core/authoring/contentScoring.js'
import { checkPackHeuristics, generateAuthorGuidelines } from '../core/authoring/educationalHeuristics.js'
import { validateLessonFile } from '../core/authoring/schemaEditor.js'
import { analyzePackReadability } from '../core/authoring/readability.js'
import { findDuplicateLessons, findDuplicateExercises } from '../core/authoring/duplicateDetection.js'
import { publishPack } from '../core/authoring/publisher.js'
import { readFileSync } from 'node:fs'
import { loadLesson } from '../core/content/packs.js'
import type { Lesson } from '../core/content/schemas.js'
import type { SkillTrack } from '../core/schemas/common.js'

export function register(program: Command): void {
  const authorCmd = new Command('author').description('Content authoring tools — create, validate, and review lessons')

  authorCmd
    .command('generate')
    .description('Scaffold a new lesson from a template')
    .requiredOption('-t, --track <track>', 'Skill track (grammar, vocabulary, listening, speaking, writing)')
    .requiredOption('-l, --level <level>', 'CEFR level (a2, b1, b2, c1, c2)')
    .requiredOption('-c, --concept <concept>', 'Concept ID (e.g. grammar/b1/present-perfect)')
    .option('-s, --style <style>', 'Template style (minimal, standard, comprehensive)', 'standard')
    .option('-o, --output <dir>', 'Output directory', '.')
    .option('--title <title>', 'Lesson title (auto-generated from concept if omitted)')
    .option('--markdown', 'Also save as .md preview', false)
    .action((options: Record<string, string>) => {
      const validTracks = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
      const validLevels = ['a2', 'b1', 'b2', 'c1', 'c2']
      const validStyles = ['minimal', 'standard', 'comprehensive']

      if (!validTracks.includes(options.track)) {
        console.error(chalk.red(`Invalid track: ${options.track}. Valid: ${validTracks.join(', ')}`))
        process.exit(1)
      }
      if (!validLevels.includes(options.level)) {
        console.error(chalk.red(`Invalid level: ${options.level}. Valid: ${validLevels.join(', ')}`))
        process.exit(1)
      }
      if (!validStyles.includes(options.style)) {
        console.error(chalk.red(`Invalid style: ${options.style}. Valid: ${validStyles.join(', ')}`))
        process.exit(1)
      }

      const lesson = generateLessonTemplate({
        track: options.track as SkillTrack,
        level: options.level.toUpperCase() as 'A2' | 'B1' | 'B2' | 'C1' | 'C2',
        concept: options.concept,
        title: options.title,
        templateStyle: options.style as 'minimal' | 'standard' | 'comprehensive',
      })

      const jsonPath = saveLessonFile(lesson, options.output)
      console.log(chalk.green('✓') + ` Lesson generated: ${chalk.cyan(jsonPath)}`)
      console.log()
      console.log(`  Title:     ${lesson.title}`)
      console.log(`  Track:     ${lesson.track}`)
      console.log(`  Level:     ${lesson.level}`)
      console.log(`  Concept:   ${lesson.concepts.join(', ')}`)
      console.log(`  Exercises: ${lesson.exercises.length}`)
      console.log(`  Minutes:   ${lesson.estimatedMinutes}`)
      console.log(`  Style:     ${options.style}`)

      if (options.markdown) {
        const mdPath = saveLessonAsMarkdown(lesson, options.output)
        console.log(chalk.green('✓') + ` Markdown preview: ${chalk.cyan(mdPath)}`)
      }

      process.exit(0)
    })

  authorCmd
    .command('preview')
    .description('Preview a lesson file in the terminal')
    .argument('<file>', 'Path to lesson JSON file')
    .action((file: string) => {
      if (!existsSync(file)) {
        console.error(chalk.red(`File not found: ${file}`))
        process.exit(1)
      }

      const validation = validateLessonFile(file)
      if (!validation.valid) {
        console.error(chalk.red('Lesson file has validation errors:'))
        for (const err of validation.errors) {
          console.error(`  ${chalk.red('✖')} ${err.field}: ${err.message}`)
        }
        process.exit(1)
      }

      const raw = JSON.parse(readFileSync(file, 'utf-8'))
      const preview = previewLesson(raw)
      console.log(preview)
      process.exit(0)
    })

  authorCmd
    .command('check')
    .description('Check lesson quality (validation + heuristics + readability)')
    .argument('<path>', 'Path to lesson JSON file or pack directory')
    .action((path: string) => {
      if (!existsSync(path)) {
        console.error(chalk.red(`Path not found: ${path}`))
        process.exit(1)
      }

      const isPack = statSync(path).isDirectory() && existsSync(join(path, 'manifest.json'))

      if (isPack) {
        console.log(chalk.bold(`\nQuality Report: ${path}\n`))

        // Score
        const scoreReport = scorePack(path)
        console.log(chalk.bold('Content Scores:'))
        for (const ls of scoreReport.lessons) {
          const pct = Math.round((ls.total / ls.maxTotal) * 100)
          const color = pct >= 80 ? chalk.green : pct >= 50 ? chalk.yellow : chalk.red
          console.log(`  ${color(`${pct}%`)} ${ls.lessonId} (${ls.total}/${ls.maxTotal})`)
        }
        console.log(`  Average: ${Math.round(scoreReport.averageTotal)}%`)
        console.log()

        // Heuristics
        const heuristics = checkPackHeuristics(path)
        console.log(chalk.bold('Heuristics:'))
        const hSummary = heuristics.summary
        console.log(`  Passed: ${chalk.green(hSummary.passedChecks)}/${hSummary.totalChecks}`)
        console.log(`  Warnings: ${chalk.yellow(hSummary.warningCount)}`)
        console.log(`  Score: ${hSummary.overallScore}%`)
        console.log()

        // Readability
        const readability = analyzePackReadability(path)
        console.log(chalk.bold('Readability:'))
        console.log(`  Pack average: ${readability.packAverageIndex.toFixed(1)}`)
        console.log(`  Estimated CEFR: ~${estimateCefrFromIndex(readability.packAverageIndex)}`)
        console.log()

        // Duplicates
        const allLessons = loadAllLessonsFromPack(path)
        const dupLessons = findDuplicateLessons(allLessons)
        const dupExercises = findDuplicateExercises(allLessons)
        if (dupLessons.length > 0 || dupExercises.length > 0) {
          console.log(chalk.bold('Duplicates:'))
          for (const d of dupLessons) {
            console.log(`  ${chalk.yellow('!')} "${d.lessonA}" ≈ "${d.lessonB}" (${d.reason}, ${(d.similarity * 100).toFixed(0)}%)`)
          }
          for (const d of dupExercises) {
            console.log(`  ${chalk.yellow('!')} Exercise ${d.exerciseIdA} in ${d.lessonId} ≈ ${d.exerciseIdB} (${(d.similarity * 100).toFixed(0)}%)`)
          }
        } else {
          console.log(chalk.green('  No duplicates found.'))
        }
      } else {
        // Single file
        const raw = JSON.parse(readFileSync(path, 'utf-8'))

        const quality = validateContentQuality(raw)
        console.log(chalk.bold(`\nQuality Report: ${path}\n`))
        console.log(`  Score: ${quality.score}/100`)
        console.log(`  Status: ${quality.passed ? chalk.green('PASS') : chalk.red('FAIL')}`)
        if (quality.issues.length > 0) {
          console.log()
          for (const issue of quality.issues) {
            const icon = issue.severity === 'error' ? chalk.red('✖') : issue.severity === 'warning' ? chalk.yellow('!') : chalk.blue('i')
            const color = issue.severity === 'error' ? chalk.red : issue.severity === 'warning' ? chalk.yellow : chalk.blue
            console.log(`  ${icon} ${color(`[${issue.category}]`)} ${issue.message}`)
          }
        }
      }

      process.exit(0)
    })

  authorCmd
    .command('validate')
    .description('Validate a lesson JSON file against the schema')
    .argument('<file>', 'Path to lesson JSON file')
    .action((file: string) => {
      const result = validateLessonFile(file)
      if (result.valid) {
        console.log(chalk.green('✓') + ` ${file} — valid`)
        if (result.warnings.length > 0) {
          console.log(chalk.yellow(`\nWarnings (${result.warnings.length}):`))
          for (const w of result.warnings) {
            console.log(`  ${chalk.yellow('!')} ${w.field}: ${w.message}`)
          }
        }
      } else {
        console.error(chalk.red(`✖ ${file} — ${result.errors.length} error(s):`))
        for (const err of result.errors) {
          console.error(`  ${chalk.red('✖')} ${err.field}: ${err.message}`)
        }
        process.exit(1)
      }
      process.exit(0)
    })

  authorCmd
    .command('publish')
    .description('Validate and package a content pack for distribution')
    .argument('<path>', 'Path to the content pack directory')
    .option('-o, --output <file>', 'Output archive path', '')
    .action((path: string, options: { output: string }) => {
      if (!existsSync(path)) {
        console.error(chalk.red(`Path not found: ${path}`))
        process.exit(1)
      }

      const outputPath = options.output || `${path}.tar.gz`

      const result = publishPack(path, outputPath)
      if (result.success) {
        console.log(chalk.green('✓') + ` Pack published: ${chalk.cyan(result.outputPath)}`)
        console.log(`  Pack ID: ${result.packId}`)
        process.exit(0)
      } else {
        console.error(chalk.red('✖ Publication failed:'))
        for (const err of result.errors) {
          console.error(`  ${chalk.red('✖')} ${err}`)
        }
        process.exit(1)
      }
    })

  authorCmd
    .command('guidelines')
    .description('Print authoring guidelines')
    .action(() => {
      console.log(generateAuthorGuidelines())
      process.exit(0)
    })

  authorCmd.addHelpText('after', `
Examples:
  ${chalk.green('eng author generate -t grammar -l b1 -c grammar/b1/present-perfect')}
  ${chalk.green('eng author generate -t vocabulary -l a2 -c vocabulary/a2/daily-routines --style comprehensive --markdown')}
  ${chalk.green('eng author preview ./lessons/grammar/b1-present-perfect.json')}
  ${chalk.green('eng author check ./pack')}
  ${chalk.green('eng author validate ./lesson.json')}
  ${chalk.green('eng author publish ./pack')}
  ${chalk.green('eng author publish ./pack -o ./dist/my-pack.tar.gz')}
  ${chalk.green('eng author guidelines')}
`)

  program.addCommand(authorCmd)
}

function estimateCefrFromIndex(index: number): string {
  if (index > 80) return 'A2'
  if (index > 60) return 'B1'
  if (index > 40) return 'B2'
  if (index > 20) return 'C1'
  return 'C2'
}

function loadAllLessonsFromPack(packPath: string): Lesson[] {
  const lessonsDir = join(packPath, 'lessons')
  if (!existsSync(lessonsDir)) return []
  const lessons: Lesson[] = []
  const trackDirs = readdirSync(lessonsDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
  for (const track of trackDirs) {
    const trackDir = join(lessonsDir, track)
    const files = readdirSync(trackDir).filter(f => f.endsWith('.json'))
    for (const file of files) {
      const lessonId = file.replace(/\.json$/, '')
      const lesson = loadLesson(packPath, lessonId)
      if (lesson) lessons.push(lesson)
    }
  }
  return lessons
}
