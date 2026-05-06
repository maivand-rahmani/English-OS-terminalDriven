import { Command } from 'commander'
import chalk from 'chalk'
import process from 'node:process'
import { join } from 'node:path'
import { getDataDir } from '../core/storage/paths.js'
import { readJSON, writeJSON } from '../core/storage/jsonStore.js'
import { ConfigSchema, type Config } from '../core/schemas/config.js'
import { defaultConfig } from '../core/storage/defaults.js'

const UI_LANGUAGE_LABELS: Record<string, string> = {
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
        opts.aiModel !== undefined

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
        config.ai.baseUrl = opts.aiBaseUrl
      }

      if (opts.aiModel !== undefined) {
        config.ai.model = opts.aiModel
      }

      await writeJSON(configPath, config, ConfigSchema)
      showConfig(config, rawDataDir)
      process.exit(0)
    })
}
