import chalk from 'chalk'

export function formatError(message: string): string {
  return chalk.red(`Error: ${message}`)
}

export function formatSuccess(message: string): string {
  return chalk.green(`✓ ${message}`)
}

export function formatWarning(message: string): string {
  return chalk.yellow(`Warning: ${message}`)
}

export function formatCommand(name: string): string {
  return chalk.cyan(name)
}
