import { describe, it, expect, afterAll } from 'vitest'
import { execSync } from 'node:child_process'
import { mkdtempSync, rmSync, mkdirSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Helper to run the CLI
function runCli(args: string): string {
  try {
    const output = execSync(`npx tsx src/cli.tsx ${args}`, {
      encoding: 'utf-8',
      timeout: 5000,
    })
    return output
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string }
    return e.stdout || e.stderr || ''
  }
}

function runCliWithCode(args: string): { output: string; exitCode: number } {
  try {
    const output = execSync(`npx tsx src/cli.tsx ${args}`, {
      encoding: 'utf-8',
      timeout: 5000,
    })
    return { output, exitCode: 0 }
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; status?: number }
    return {
      output: e.stdout || e.stderr || '',
      exitCode: e.status ?? 1,
    }
  }
}

describe('CLI smoke tests', () => {
  it('shows help with --help', () => {
    const output = runCli('--help')
    expect(output).toContain('eng')
    expect(output).toContain('English OS')
    expect(output).toContain('start')
    expect(output).toContain('lesson')
    expect(output).toContain('practice')
    expect(output).toContain('speak')
    expect(output).toContain('write')
    expect(output).toContain('stats')
    expect(output).toContain('review')
    expect(output).toContain('content')
  })

  it('shows version with --version', () => {
    const output = runCli('--version')
    expect(output).toContain('1.0.0')
  })

  it('shows content subcommands in help', () => {
    const output = runCli('content --help')
    expect(output).toContain('list')
    expect(output).toContain('validate')
    expect(output).toContain('import')
    expect(output).toContain('info')
  })

  it('runs eng start', () => {
    const output = runCli('--data-dir /tmp/eng-test-cli start')
    expect(output).toContain("Today's Plan")
  })

  it('runs eng config', () => {
    const output = runCli('--data-dir /tmp/eng-test-cli config')
    expect(output).toContain('Daily goal')
  })

  it('shows eng stats needs profile', () => {
    const output = runCli('--data-dir /tmp/eng-test-cli-stats stats')
    expect(output).toContain('Run')
  })

  it('exits non-zero for unknown command', () => {
    const { exitCode } = runCliWithCode('unknown-command')
    expect(exitCode).not.toBe(0)
  })

  it('runs eng content list', () => {
    const output = runCli('content list')
    expect(output).toContain('No lesson packs installed yet')
  })
})

describe('CLI practice command', () => {
  const fixtureDir = mkdtempSync(join(tmpdir(), 'eng-test-practice-'))
  const contentDir = join(fixtureDir, 'content')

  afterAll(() => {
    rmSync(fixtureDir, { recursive: true, force: true })
  })

  it('shows available tracks when no track is specified', () => {
    mkdirSync(contentDir, { recursive: true })
    cpSync('src/content/test-pack', join(contentDir, 'test-pack'), { recursive: true })
    const output = runCli(`--data-dir ${fixtureDir} practice`)
    expect(output).toContain('Available practice tracks')
    expect(output).toContain('grammar')
    // Should show lesson and exercise counts
    expect(output).toContain('lessons')
  })

  it('rejects invalid track name', () => {
    const { exitCode, output } = runCliWithCode(`--data-dir ${fixtureDir} practice invalid-track`)
    expect(exitCode).toBe(1)
    expect(output).toContain('Invalid track')
  })
})

describe('CLI speak and write help', () => {
  it('shows speak command in help', () => {
    const output = runCli('speak --help')
    expect(output).toContain('speak')
    expect(output).toContain('transcript')
  })

  it('shows write command in help', () => {
    const output = runCli('write --help')
    expect(output).toContain('write')
    expect(output).toContain('practice')
  })
})

describe('CLI lesson command', () => {
  const fixtureDir = mkdtempSync(join(tmpdir(), 'eng-test-lesson-'))
  const contentDir = join(fixtureDir, 'content')

  afterAll(() => {
    rmSync(fixtureDir, { recursive: true, force: true })
  })

  it('marks a lesson as completed with --done flag', () => {
    mkdirSync(contentDir, { recursive: true })
    cpSync('src/content/test-pack', join(contentDir, 'test-pack'), { recursive: true })
    const output = runCli(`--data-dir ${fixtureDir} lesson present-simple --done`)
    expect(output).toContain('Lesson marked as complete')
    expect(output).toContain('Grammar score: 10')
  })
})

describe('CLI config command', () => {
  it('eng config --ui-language sets the language correctly', () => {
    const output = runCli('--data-dir /tmp/eng-test-cli-config-ui config --ui-language en')
    expect(output).toContain('English only')
  })

  it('eng config --ui-language invalid rejects with error', () => {
    const { exitCode, output } = runCliWithCode('--data-dir /tmp/eng-test-cli-config-ui-invalid config --ui-language fr')
    expect(exitCode).toBe(1)
    expect(output).toContain('UI language must be en, ru, or en-ru-hints')
  })

  it('eng config --ai-base-url invalid rejects with error', () => {
    const { exitCode, output } = runCliWithCode('--data-dir /tmp/eng-test-cli-config-url config --ai-base-url "not a url"')
    expect(exitCode).toBe(1)
    expect(output).toContain('AI base URL must be a valid URL')
  })
})

describe('CLI stats command', () => {
  const fixtureDir = mkdtempSync(join(tmpdir(), 'eng-test-stats-'))
  const contentDir = join(fixtureDir, 'content')

  afterAll(() => {
    rmSync(fixtureDir, { recursive: true, force: true })
  })

  it('shows all stats sections when profile and data exist', () => {
    mkdirSync(contentDir, { recursive: true })
    cpSync('src/content/test-pack', join(contentDir, 'test-pack'), { recursive: true })
    runCli(`--data-dir ${fixtureDir} start`)

    const output = runCli(`--data-dir ${fixtureDir} stats`)

    expect(output).toContain('Progress')
    expect(output).toContain('Grammar')
    expect(output).toContain('This week')
    expect(output).toContain('Minutes:')
    expect(output).toContain('Next action')
  })
})
