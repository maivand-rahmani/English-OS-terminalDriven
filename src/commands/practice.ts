import { Command } from 'commander'
import process from 'node:process'

export function register(program: Command): void {
  program
    .command('practice')
    .description('Start practice mode for a skill track')
    .argument('[track]', 'Skill track to practice')
    .action((track?: string) => {
      const suffix = track ? ` for "${track}"` : ''
      console.log(`Practice mode${suffix} (coming soon)`)
      process.exit(0)
    })
}
