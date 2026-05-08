import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export interface RunningCommand {
  sendInput: (input: string) => void
  kill: () => void
}

export interface CommandRunnerRequest {
  args: string[]
  dataDir: string
  onOutput: (chunk: string) => void
  onExit: (code: number | null) => void
}

export type CommandRunner = (request: CommandRunnerRequest) => RunningCommand

function resolveCliEntry(): string {
  const jsEntry = fileURLToPath(new URL('../cli.js', import.meta.url))
  if (existsSync(jsEntry)) {
    return jsEntry
  }

  return fileURLToPath(new URL('../cli.tsx', import.meta.url))
}

function normalizeArgs(args: string[]): string[] {
  if (args[0] === 'eng') {
    return args.slice(1)
  }

  return args
}

export function createProcessCommandRunner(): CommandRunner {
  const cliEntry = resolveCliEntry()

  return ({ args, dataDir, onOutput, onExit }) => {
    const child = spawn(
      process.execPath,
      [...process.execArgv, cliEntry, '--data-dir', dataDir, ...normalizeArgs(args)],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: process.env,
      },
    )

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')

    child.stdout.on('data', (chunk: string) => {
      onOutput(chunk)
    })

    child.stderr.on('data', (chunk: string) => {
      onOutput(chunk)
    })

    child.on('close', (code) => {
      onExit(code)
    })

    return {
      sendInput(input: string) {
        child.stdin.write(input)
      },
      kill() {
        if (!child.killed) {
          child.kill('SIGTERM')
        }
      },
    }
  }
}

export function parseCommandInput(input: string): string[] {
  const tokens: string[] = []
  const pattern = /"([^"]*)"|'([^']*)'|`([^`]*)`|(\S+)/g
  let match: RegExpExecArray | null

  while ((match = pattern.exec(input)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3] ?? match[4])
  }

  return tokens
}
