import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import ora from 'ora'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { discoverPacks, loadManifest, loadLesson } from '../core/content/packs.js'
import { validatePack } from '../core/content/validate.js'

export function registerCommands(program: Command): void {
  // Top-level commands
  program
    .command('start')
    .description("Show or create today's learning plan")
    .action(() => {
      console.log("Today's learning plan (coming soon)")
      process.exit(0)
    })

  program
    .command('lesson')
    .description('Open a lesson by topic ID')
    .argument('<topic>', 'Topic ID to study')
    .action((topic: string) => {
      console.log(`Lesson on "${topic}" (coming soon)`)
      process.exit(0)
    })

  program
    .command('practice')
    .description('Start practice mode for a skill track')
    .argument('[track]', 'Skill track to practice')
    .action((track?: string) => {
      const suffix = track ? ` for "${track}"` : ''
      console.log(`Practice mode${suffix} (coming soon)`)
      process.exit(0)
    })

  program
    .command('speak')
    .description('Start speaking transcript mode')
    .action(() => {
      console.log('Speaking transcript mode (coming soon)')
      process.exit(0)
    })

  program
    .command('write')
    .description('Start writing practice')
    .action(() => {
      console.log('Writing practice (coming soon)')
      process.exit(0)
    })

  program
    .command('log')
    .description('Record a study session manually')
    .action(() => {
      console.log('Study session log (coming soon)')
      process.exit(0)
    })

  program
    .command('stats')
    .description('Show your progress and stats')
    .action(() => {
      console.log('Progress and stats (coming soon)')
      process.exit(0)
    })

  program
    .command('review')
    .description('Review due mistakes and topics')
    .action(() => {
      console.log('Review due mistakes and topics (coming soon)')
      process.exit(0)
    })

  program
    .command('config')
    .description('View or update settings')
    .action(() => {
      console.log('Settings (coming soon)')
      process.exit(0)
    })

  // Content subcommands (registered as a sub-command program)
  const contentCmd = new Command('content').description('Manage lesson and resource packs')

  contentCmd
    .command('list')
    .description('List installed content packs')
    .action(() => {
      const dataDirOpt = program.opts().dataDir
      const dataDir = getDataDir(dataDirOpt)
      const contentDir = getContentDir(dataDir)
      const packs = discoverPacks(contentDir)
      if (packs.length === 0) {
        console.log(chalk.bold('Content Packs'))
        console.log()
        console.log('No lesson packs installed yet.')
        console.log()
        console.log('English OS is ready. Add a content pack to start lessons:')
        console.log(`  eng content validate ./packs/my-pack`)
        console.log(`  eng content import ./packs/my-pack`)
        process.exit(0)
      }
      console.log(chalk.bold('Content Packs'))
      console.log()
      for (const pack of packs) {
        console.log(`${chalk.cyan(pack.packId)}  v${pack.version}  ${pack.levels.join('/')}  ${pack.tracks.join(', ')}  ${pack.lessonCount} lessons`)
      }
      console.log()
      console.log('Next: ' + chalk.cyan(`eng lesson <lesson-id>`))
      process.exit(0)
    })

  contentCmd
    .command('validate')
    .description('Validate a content pack')
    .argument('<path>', 'Path to the content pack')
    .action((path: string) => {
      const spinner = ora('Validating...').start()

      if (!existsSync(path)) {
        spinner.fail('Path does not exist')
        console.error(chalk.red(`Path not found: ${path}`))
        process.exit(1)
      }

      const result = validatePack(path)

      if (result.valid) {
        spinner.succeed('Valid')
        console.log()
        console.log(`  Lessons: ${result.stats?.lessonCount ?? 0}`)
        console.log(`  Levels:  ${result.stats?.levels?.join(', ') ?? '-'}`)
        console.log(`  Tracks:  ${result.stats?.tracks?.join(', ') ?? '-'}`)
        if (result.warnings.length > 0) {
          console.log()
          console.log(chalk.yellow(`Warnings (${result.warnings.length}):`))
          for (const w of result.warnings) {
            console.log(`  ${chalk.yellow('!')} ${w.file}: ${w.message}`)
          }
        }
        process.exit(0)
      } else {
        spinner.fail('Validation failed')
        console.log()
        console.log(chalk.red(`Errors (${result.errors.length}):`))
        for (const e of result.errors) {
          console.log(`  ${chalk.red('✖')} ${e.file}: ${e.message}`)
        }
        if (result.warnings.length > 0) {
          console.log()
          console.log(chalk.yellow(`Warnings (${result.warnings.length}):`))
          for (const w of result.warnings) {
            console.log(`  ${chalk.yellow('!')} ${w.file}: ${w.message}`)
          }
        }
        process.exit(1)
      }
    })

  contentCmd
    .command('import')
    .description('Import a content pack')
    .argument('<path>', 'Path to the content pack')
    .action((path: string) => {
      const spinner = ora('Validating...').start()

      if (!existsSync(path)) {
        spinner.fail('Path does not exist')
        console.error(chalk.red(`Path not found: ${path}`))
        process.exit(1)
      }

      const result = validatePack(path)

      if (!result.valid) {
        spinner.fail('Validation failed')
        console.log()
        console.log(chalk.red(`Errors (${result.errors.length}):`))
        for (const e of result.errors) {
          console.log(`  ${chalk.red('✖')} ${e.file}: ${e.message}`)
        }
        process.exit(1)
      }

      try {
        const manifestRaw = readFileSync(join(path, 'manifest.json'), 'utf-8')
        const manifest = JSON.parse(manifestRaw)
        const dataDir = getDataDir(program.opts().dataDir)
        const contentDir = getContentDir(dataDir)
        const destPath = join(contentDir, manifest.id)

        spinner.text = `Importing to ${destPath}...`

        if (existsSync(destPath)) {
          rmSync(destPath, { recursive: true })
        }

        cpSync(path, destPath, { recursive: true })

        spinner.succeed(`Imported ${chalk.cyan(manifest.id)}`)
        console.log()
        console.log(`  Name:     ${manifest.name}`)
        console.log(`  Version:  ${manifest.version}`)
        console.log(`  Levels:   ${result.stats?.levels?.join(', ') ?? '-'}`)
        console.log(`  Tracks:   ${result.stats?.tracks?.join(', ') ?? '-'}`)
        console.log(`  Lessons:  ${result.stats?.lessonCount ?? 0}`)
        process.exit(0)
      } catch (err) {
        spinner.fail('Import failed')
        console.error(chalk.red(`Error importing pack: ${err instanceof Error ? err.message : err}`))
        process.exit(1)
      }
    })

  contentCmd
    .command('info')
    .description('Show content pack details')
    .argument('<pack-id>', 'Content pack ID')
    .action((packId: string) => {
      const dataDir = getDataDir(program.opts().dataDir)
      const contentDir = getContentDir(dataDir)
      const packs = discoverPacks(contentDir)
      const pack = packs.find(p => p.packId === packId)

      if (!pack) {
        console.error(chalk.red(`Pack not found: ${packId}`))
        process.exit(1)
      }

      console.log(chalk.bold(pack.name))
      console.log()
      console.log(`  ID:      ${pack.packId}`)
      console.log(`  Version: ${pack.version}`)
      console.log(`  Levels:  ${pack.levels.join(', ')}`)
      console.log(`  Tracks:  ${pack.tracks.join(', ')}`)
      console.log(`  Lessons: ${pack.lessonCount}`)
      console.log(`  Description: ${pack.description}`)
      process.exit(0)
    })

  contentCmd.addHelpText('after', `
Examples:
  ${chalk.green('eng content list')}             List installed packs
  ${chalk.green('eng content validate ./pack')}  Validate a pack
  ${chalk.green('eng content import ./pack')}    Import a validated pack
  ${chalk.green('eng content info my-pack')}     Show pack details
`)

  program.addCommand(contentCmd)
}
