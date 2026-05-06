import { Command } from 'commander'
import process from 'node:process'

export function register(program: Command): void {
  program
    .command('review')
    .description('Review due mistakes and topics')
    .action(() => {
      console.log('Review due mistakes and topics (coming soon)')
      process.exit(0)
    })
}
