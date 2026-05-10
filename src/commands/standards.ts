import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import ora from 'ora'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { initLessonStandards, getLessonStandards, hasLessonStandards } from '../core/content/lessonStandards.js'
import { validatePack } from '../core/content/validate.js'
import { LessonSchema } from '../core/content/schemas.js'

function getStandards() {
  if (hasLessonStandards()) return getLessonStandards()
  return initLessonStandards()
}

function loadLessonsFromPack(packPath: string): Array<{ lesson: any; file: string }> {
  const lessonsDir = join(packPath, 'lessons')
  if (!existsSync(lessonsDir)) return []

  const results: Array<{ lesson: any; file: string }> = []
  const trackDirs = readdirSync(lessonsDir, { withFileTypes: true })

  for (const entry of trackDirs) {
    if (!entry.isDirectory()) continue
    const trackDir = join(lessonsDir, entry.name)
    const lessonFiles = readdirSync(trackDir).filter(f => f.endsWith('.json'))

    for (const file of lessonFiles) {
      const filePath = join(trackDir, file)
      try {
        const raw = readFileSync(filePath, 'utf-8')
        const parsed = JSON.parse(raw)
        const lesson = LessonSchema.parse(parsed)
        results.push({ lesson, file: join('lessons', entry.name, file) })
      } catch {}
    }
  }

  return results
}

export function register(program: Command): void {
  const standardsCmd = new Command('standards').description('Manage lesson quality standards and validation')

  standardsCmd
    .command('list')
    .description('List all standard rules')
    .action(() => {
      try {
        const standards = getStandards()
        const rules = standards.getRules()

        console.log()
        console.log(chalk.bold('Lesson Standards Rules'))
        console.log()

        if (rules.length === 0) {
          console.log('No rules defined.')
          process.exit(0)
        }

        for (const rule of rules) {
          const severityColor = rule.severity === 'error' ? chalk.red : chalk.yellow
          const valueStr = typeof rule.value === 'boolean'
            ? rule.value ? 'true' : 'false'
            : Array.isArray(rule.value)
              ? `[${rule.value.join(', ')}]`
              : String(rule.value)

          console.log(`  ${chalk.cyan(rule.id)}`)
          console.log(`    Field:    ${rule.field}`)
          console.log(`    Operator: ${rule.operator}`)
          console.log(`    Value:    ${valueStr}`)
          console.log(`    Severity: ${severityColor(rule.severity)}`)
          console.log(`    Message:  ${rule.message}`)
          console.log()
        }

        console.log(`Total: ${rules.length} rules`)
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  standardsCmd
    .command('check')
    .description('Validate lessons in a content pack against standards')
    .argument('<path>', 'Path to the content pack')
    .action((path: string) => {
      try {
        const spinner = ora('Validating...').start()

        if (!existsSync(path)) {
          spinner.fail('Path does not exist')
          console.error(chalk.red(`Path not found: ${path}`))
          process.exit(1)
        }

        const packResult = validatePack(path)
        if (!packResult.valid) {
          spinner.fail('Pack structure validation failed')
          console.log()
          console.log(chalk.red(`Errors (${packResult.errors.length}):`))
          for (const e of packResult.errors) {
            console.log(`  ${chalk.red('✖')} ${e.file}: ${e.message}`)
          }
          if (packResult.warnings.length > 0) {
            console.log()
            console.log(chalk.yellow(`Warnings (${packResult.warnings.length}):`))
            for (const w of packResult.warnings) {
              console.log(`  ${chalk.yellow('!')} ${w.file}: ${w.message}`)
            }
          }
          process.exit(1)
        }

        spinner.text = 'Loading lessons...'
        const loaded = loadLessonsFromPack(path)
        const lessons = loaded.map(l => l.lesson)

        if (lessons.length === 0) {
          spinner.warn('No valid lessons found')
          console.log()
          console.log(chalk.yellow('No lessons could be loaded from the pack.'))
          process.exit(0)
        }

        spinner.text = `Checking ${lessons.length} lessons against standards...`
        const standards = getStandards()
        const result = standards.validateLessons(lessons)

        if (result.valid) {
          spinner.succeed(`All ${result.stats.totalLessons} lessons pass standards`)
        } else {
          spinner.fail(`${result.stats.failed} of ${result.stats.totalLessons} lessons fail standards`)
        }

        console.log()
        console.log(`  Lessons:  ${result.stats.totalLessons}`)
        console.log(`  Passed:   ${chalk.green(String(result.stats.passed))}`)
        console.log(`  Failed:   ${result.stats.failed > 0 ? chalk.red(String(result.stats.failed)) : String(result.stats.failed)}`)
        console.log(`  Errors:   ${result.stats.totalErrors > 0 ? chalk.red(String(result.stats.totalErrors)) : '0'}`)
        console.log(`  Warnings: ${result.stats.totalWarnings > 0 ? chalk.yellow(String(result.stats.totalWarnings)) : '0'}`)

        if (result.errors.length > 0) {
          console.log()
          console.log(chalk.red(`Errors (${result.errors.length}):`))
          for (const v of result.errors) {
            console.log(`  ${chalk.red('✖')} ${chalk.cyan(v.lessonId)}: ${v.message}`)
          }
        }

        if (result.warnings.length > 0) {
          console.log()
          console.log(chalk.yellow(`Warnings (${result.warnings.length}):`))
          for (const v of result.warnings) {
            console.log(`  ${chalk.yellow('!')} ${chalk.cyan(v.lessonId)}: ${v.message}`)
          }
        }

        console.log()
        process.exit(result.valid ? 0 : 1)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  standardsCmd
    .command('info')
    .description('Show details of a specific standard rule')
    .argument('<rule-id>', 'Standard rule ID')
    .action((ruleId: string) => {
      try {
        const standards = getStandards()
        const rule = standards.getRule(ruleId)

        if (!rule) {
          console.error(chalk.red(`Rule not found: ${ruleId}`))
          process.exit(1)
        }

        const severityColor = rule.severity === 'error' ? chalk.red : chalk.yellow
        const valueStr = typeof rule.value === 'boolean'
          ? rule.value ? 'true' : 'false'
          : Array.isArray(rule.value)
            ? `[${rule.value.join(', ')}]`
            : String(rule.value)

        console.log()
        console.log(chalk.bold(`Rule: ${chalk.cyan(rule.id)}`))
        console.log()
        console.log(`  Field:     ${rule.field}`)
        console.log(`  Operator:  ${rule.operator}`)
        console.log(`  Value:     ${valueStr}`)
        console.log(`  Severity:  ${severityColor(rule.severity)}`)
        console.log(`  Message:   ${rule.message}`)
        console.log()
        process.exit(0)
      } catch (err) {
        console.error(chalk.red(`Error: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  standardsCmd.addHelpText('after', `
Examples:
  ${chalk.green('eng standards list')}            List all standard rules
  ${chalk.green('eng standards check ./pack')}    Validate lessons in a pack
  ${chalk.green('eng standards info min-5-exercises')}  Show rule details
`)

  program.addCommand(standardsCmd)
}
