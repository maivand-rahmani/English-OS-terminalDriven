#!/usr/bin/env node
import { program } from 'commander'
import { registerCommands } from './commands/index.js'

program
  .name('eng')
  .description('English OS 2.0 — terminal-driven English learning')
  .version('1.0.0')
  .option('--data-dir <path>', 'custom data directory path')
  .action(() => {
    // Default action: launch TUI dashboard (placeholder)
    console.log('Launching English OS...')
    console.log('The full-screen dashboard will be available in a future milestone.')
    console.log('Run "eng --help" to see available commands.')
  })

registerCommands(program)

program.parse()
