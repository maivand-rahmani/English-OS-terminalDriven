import { Command } from 'commander'
import process from 'node:process'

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
      console.log('Installed content packs (coming soon)')
      process.exit(0)
    })

  contentCmd
    .command('validate')
    .description('Validate a content pack')
    .argument('<path>', 'Path to the content pack')
    .action((path: string) => {
      console.log(`Validating content pack at ${path} (coming soon)`)
      process.exit(0)
    })

  contentCmd
    .command('import')
    .description('Import a content pack')
    .argument('<path>', 'Path to the content pack')
    .action((path: string) => {
      console.log(`Importing content pack from ${path} (coming soon)`)
      process.exit(0)
    })

  contentCmd
    .command('info')
    .description('Show content pack details')
    .argument('<pack-id>', 'Content pack ID')
    .action((packId: string) => {
      console.log(`Content pack info for ${packId} (coming soon)`)
      process.exit(0)
    })

  program.addCommand(contentCmd)
}
