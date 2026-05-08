import { Command } from 'commander'
import chalk from 'chalk'
import process from 'node:process'
import { join } from 'node:path'
import { getDataDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { ConfigSchema, type Config } from '../core/schemas/config.js'
import { defaultConfig } from '../core/storage/defaults.js'

const UI_LANGUAGE_LABELS: Record<string, string> = {
  'en': 'English only',
  'ru': 'Russian only',
  'en-ru-hints': 'English with Russian hints',
}

function formatUiLanguage(code: string): string {
  return UI_LANGUAGE_LABELS[code] ?? code
}

function showConfig(config: Config, rawDataDir: string): void {
  console.log(chalk.bold('Config'))
  console.log()
  console.log(`  ${chalk.cyan('Daily goal:'.padEnd(14))}${chalk.white(`${config.dailyGoalMinutes} minutes`)}`)
  console.log(`  ${chalk.cyan('UI language:'.padEnd(14))}${chalk.white(formatUiLanguage(config.uiLanguage))}`)
  console.log(`  ${chalk.cyan('AI enabled:'.padEnd(14))}${chalk.white(config.ai.enabled ? 'yes' : 'no')}`)
  console.log(`  ${chalk.cyan('AI model:'.padEnd(14))}${chalk.white(config.ai.model)}`)
  console.log(`  ${chalk.cyan('AI base URL:'.padEnd(14))}${chalk.white(config.ai.baseUrl)}`)
  console.log(`  ${chalk.cyan('Data dir:'.padEnd(14))}${chalk.white(rawDataDir)}`)
}

export function register(program: Command, options?: { dataDir?: string }): void {
  program
    .command('config')
    .description('View or update settings')
    .option('--daily-goal-minutes <number>', 'Set daily goal in minutes')
    .option('--ai-enabled <boolean>', 'Enable or disable AI features')
    .option('--ai-base-url <url>', 'Set AI API base URL')
    .option('--ai-model <model>', 'Set AI model identifier')
    .option('--ui-language <code>', 'Set UI language mode (en, ru, en-ru-hints)')
    .action(async (opts) => {
      const dataDirOpt = program.opts()['dataDir'] ?? options?.dataDir
      const rawDataDir = dataDirOpt ?? '~/.english-os'
      const dataDir = getDataDir(dataDirOpt)
      const configPath = join(dataDir, 'config.json')

      const config = await readJSON(configPath, ConfigSchema, defaultConfig())

      const hasChanges =
        opts.dailyGoalMinutes !== undefined ||
        opts.aiEnabled !== undefined ||
        opts.aiBaseUrl !== undefined ||
        opts.aiModel !== undefined ||
        opts.uiLanguage !== undefined

      if (!hasChanges) {
        showConfig(config, rawDataDir)
        process.exit(0)
      }

      if (opts.dailyGoalMinutes !== undefined) {
        const val = parseInt(opts.dailyGoalMinutes, 10)
        if (isNaN(val) || val < 10 || val > 480) {
          console.error(chalk.red('Error: daily goal must be a number between 10 and 480'))
          process.exit(1)
        }
        config.dailyGoalMinutes = val
      }

      if (opts.aiEnabled !== undefined) {
        const lower = opts.aiEnabled.toLowerCase()
        if (lower === 'true' || lower === 'yes') {
          config.ai.enabled = true
        } else if (lower === 'false' || lower === 'no') {
          config.ai.enabled = false
        } else {
          console.error(chalk.red('Error: ai-enabled must be "true", "false", "yes", or "no"'))
          process.exit(1)
        }
      }

      if (opts.aiBaseUrl !== undefined) {
        try {
          new URL(opts.aiBaseUrl)
        } catch {
          console.error(chalk.red('Error: AI base URL must be a valid URL'))
          process.exit(1)
        }
        config.ai.baseUrl = opts.aiBaseUrl
      }

      if (opts.aiModel !== undefined) {
        if (opts.aiModel.trim().length === 0) {
          console.error(chalk.red('Error: AI model must not be empty'))
          process.exit(1)
        }
        config.ai.model = opts.aiModel
      }

      if (opts.uiLanguage !== undefined) {
        const validLanguages = ['en', 'ru', 'en-ru-hints'] as const
        if (!validLanguages.includes(opts.uiLanguage)) {
          console.error(chalk.red('Error: UI language must be en, ru, or en-ru-hints'))
          process.exit(1)
        }
        config.uiLanguage = opts.uiLanguage
      }

      await writeJSON(configPath, config, ConfigSchema)
      showConfig(config, rawDataDir)
      process.exit(0)
    })
    .addHelpText('after', `
Examples:
  ${chalk.green('eng config')}                          View current settings
  ${chalk.green('eng config --daily-goal-minutes 60')}  Set daily goal to 60 minutes
  ${chalk.green('eng config --ai-enabled false')}       Disable AI features
`)
}
