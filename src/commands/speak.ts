import { Command } from 'commander'
import process from 'node:process'

export function register(program: Command): void {
  program
    .command('speak')
    .description('Start speaking transcript mode')
    .action(() => {
      console.log('Speaking transcript mode (coming soon)')
      process.exit(0)
    })
}
