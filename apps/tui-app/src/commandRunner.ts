import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { ProcessRunner, RunningProcess } from 'runeframe'

interface CliLaunchTarget {
  runner: string
  entry: string
}

function resolveCliLaunchTarget(): CliLaunchTarget {
  const sourceEntry = fileURLToPath(new URL('../../../src/cli.tsx', import.meta.url))
  const tsxRunner = fileURLToPath(new URL('../../../node_modules/tsx/dist/cli.mjs', import.meta.url))
  if (existsSync(sourceEntry) && existsSync(tsxRunner)) {
    return { runner: tsxRunner, entry: sourceEntry }
  }

  const builtEntry = fileURLToPath(new URL('../../../dist/cli.js', import.meta.url))
  if (existsSync(builtEntry)) {
    return { runner: builtEntry, entry: builtEntry }
  }

  return { runner: tsxRunner, entry: sourceEntry }
}

function parseCommandInput(input: string): string[] {
  const tokens: string[] = []
  const pattern = /"([^"]*)"|'([^']*)'|`([^`]*)`|(\S+)/g
  let match = pattern.exec(input)

  while (match !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3] ?? match[4])
    match = pattern.exec(input)
  }

  return tokens
}

function normalizeArgs(command: string): string[] {
  const args = parseCommandInput(command)
  if (args[0] === 'eng') {
    return args.slice(1)
  }

  return args
}

class CliRunningProcess implements RunningProcess {
  private readonly stdoutListeners = new Set<(data: string) => void>()
  private readonly stderrListeners = new Set<(data: string) => void>()
  private readonly exitListeners = new Set<(code: number | null) => void>()

  constructor(private readonly child: ReturnType<typeof spawn>) {
    this.child.stdout?.setEncoding('utf8')
    this.child.stderr?.setEncoding('utf8')

    this.child.stdout?.on('data', (chunk: string) => {
      for (const listener of this.stdoutListeners) {
        listener(chunk)
      }
    })

    this.child.stderr?.on('data', (chunk: string) => {
      for (const listener of this.stderrListeners) {
        listener(chunk)
      }
    })

    this.child.on('close', (code) => {
      for (const listener of this.exitListeners) {
        listener(code)
      }
    })
  }

  sendStdin(data: string) {
    this.child.stdin?.write(data)
  }

  kill() {
    if (!this.child.killed) {
      this.child.kill('SIGTERM')
    }
  }

  onStdout(cb: (data: string) => void) {
    this.stdoutListeners.add(cb)
    return () => {
      this.stdoutListeners.delete(cb)
    }
  }

  onStderr(cb: (data: string) => void) {
    this.stderrListeners.add(cb)
    return () => {
      this.stderrListeners.delete(cb)
    }
  }

  onExit(cb: (code: number | null) => void) {
    this.exitListeners.add(cb)
    return () => {
      this.exitListeners.delete(cb)
    }
  }
}

class CliProcessRunner implements ProcessRunner {
  private readonly launchTarget = resolveCliLaunchTarget()

  constructor(private readonly dataDir: string) {}

  spawn(command: string): RunningProcess {
    const args = this.launchTarget.runner === this.launchTarget.entry
      ? [...process.execArgv, this.launchTarget.entry]
      : [...process.execArgv, this.launchTarget.runner, this.launchTarget.entry]
    const child = spawn(
      process.execPath,
      [...args, '--data-dir', this.dataDir, ...normalizeArgs(command)],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: process.env,
      },
    )

    return new CliRunningProcess(child)
  }
}

export function createCliProcessRunner(dataDir: string): ProcessRunner {
  return new CliProcessRunner(dataDir)
}
