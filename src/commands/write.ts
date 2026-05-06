import { Command } from 'commander'
import process from 'node:process'

export function register(program: Command): void {
  program
    .command('write')
    .description('Start writing practice')
    .action(() => {
      console.log('Writing practice (coming soon)')
      process.exit(0)
    })
}
