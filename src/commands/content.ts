import { Command } from 'commander'
import process from 'node:process'
import chalk from 'chalk'
import ora from 'ora'
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { getDataDir, getContentDir } from '../core/storage/paths.js'
import { discoverBundledPacks, discoverPacks } from '../core/content/packs.js'
import { validatePack } from '../core/content/validate.js'
import { initRegistry } from '../core/content/registry.js'
import { saveRegistryToCache } from '../core/content/packRegistry.js'

function rebuildRegistry(dataDir: string, contentDir: string): void {
  try {
    const registry = initRegistry(contentDir)
    saveRegistryToCache(dataDir, registry)
  } catch {
    // Registry rebuild is best-effort
  }
}

function importPackFromPath(path: string, program: Command): void {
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

    const isUpdate = existsSync(destPath)
    let oldVersion: string | null = null

    if (isUpdate) {
      spinner.stop()
      const existingManifestRaw = readFileSync(join(destPath, 'manifest.json'), 'utf-8')
      const existingManifest = JSON.parse(existingManifestRaw)
      oldVersion = existingManifest.version
      console.log(chalk.blue(`Pack ${manifest.name} v${chalk.cyan(oldVersion)} is already installed. Updating to v${chalk.cyan(manifest.version)}...`))
      spinner.start('Updating...')
    } else {
      spinner.text = `Importing to ${destPath}...`
    }

    cpSync(path, destPath, { recursive: true })
    rebuildRegistry(dataDir, contentDir)

    if (isUpdate && oldVersion) {
      spinner.succeed(`Updated ${chalk.cyan(manifest.name)}`)
      console.log()
      console.log(`  Name:     ${manifest.name}`)
      console.log(`  Version:  ${chalk.cyan(oldVersion)} → ${chalk.cyan(manifest.version)}`)
      console.log(`  Levels:   ${result.stats?.levels?.join(', ') ?? '-'}`)
      console.log(`  Tracks:   ${result.stats?.tracks?.join(', ') ?? '-'}`)
      console.log(`  Lessons:  ${result.stats?.lessonCount ?? 0}`)
      console.log()
      console.log(chalk.green('Updated successfully. Progress is preserved.'))
    } else {
      spinner.succeed(`Imported ${chalk.cyan(manifest.id)}`)
      console.log()
      console.log(`  Name:     ${manifest.name}`)
      console.log(`  Version:  ${chalk.cyan(manifest.version)}`)
      console.log(`  Levels:   ${result.stats?.levels?.join(', ') ?? '-'}`)
      console.log(`  Tracks:   ${result.stats?.tracks?.join(', ') ?? '-'}`)
      console.log(`  Lessons:  ${result.stats?.lessonCount ?? 0}`)
    }
    process.exit(0)
  } catch (err) {
    spinner.fail('Import failed')
    console.error(chalk.red(`Error importing pack: ${err instanceof Error ? err.message : err}`))
    process.exit(1)
  }
}

export function register(program: Command): void {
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
        console.log('English OS is ready. Install a bundled content pack to start lessons:')
        console.log(`  eng content available`)
        console.log(`  eng content install master-pack`)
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
    .command('available')
    .description('List bundled content packs available to install')
    .action(() => {
      const dataDir = getDataDir(program.opts().dataDir)
      const contentDir = getContentDir(dataDir)
      const packs = discoverBundledPacks(contentDir)

      console.log(chalk.bold('Available Content Packs'))
      console.log()

      if (packs.length === 0) {
        console.log('No bundled content packs are available.')
        process.exit(0)
      }

      for (const pack of packs) {
        const status = pack.installed ? chalk.green('installed') : chalk.yellow('available')
        console.log(`${chalk.cyan(pack.packId)}  v${pack.version}  ${pack.levels.join('/')}  ${pack.tracks.join(', ')}  ${pack.lessonCount} lessons  ${status}`)
      }

      console.log()
      console.log(`Install a pack with ${chalk.cyan('eng content install <pack-id>')}`)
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
      importPackFromPath(path, program)
    })

  contentCmd
    .command('install')
    .description('Install a bundled content pack by ID')
    .argument('<pack-id>', 'Bundled content pack ID')
    .action((packId: string) => {
      const dataDir = getDataDir(program.opts().dataDir)
      const contentDir = getContentDir(dataDir)
      const available = discoverBundledPacks(contentDir)
      const pack = available.find((entry) => entry.packId === packId)

      if (!pack) {
        console.error(chalk.red(`Bundled pack not found: ${packId}`))
        console.log(chalk.yellow("Run 'eng content available' to see installable packs."))
        process.exit(1)
      }

      importPackFromPath(pack.sourcePath, program)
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
  ${chalk.green('eng content available')}        List bundled packs you can install
  ${chalk.green('eng content install master-pack')} Install a bundled pack by ID
  ${chalk.green('eng content validate ./pack')}  Validate a pack
  ${chalk.green('eng content import ./pack')}    Import a validated pack
  ${chalk.green('eng content info my-pack')}     Show pack details
`)

  program.addCommand(contentCmd)
}
