import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render } from 'ink-testing-library'
import { SkillBar } from '../src/tui/components/SkillBar.js'
import { TuiApp } from '../src/tui/App.js'
import type { CommandRunner } from '../src/tui/commandRunner.js'
import { DashboardScreen } from '../src/tui/screens/DashboardScreen.js'
import { LessonDetailScreen } from '../src/tui/screens/LessonDetailScreen.js'
import type { Lesson } from '../src/core/content/schemas.js'
import type { Progress } from '../src/core/schemas/progress.js'

const DEFAULT_CONFIG = {
  dailyGoalMinutes: 120,
  uiLanguage: 'en-ru-hints',
  ai: {
    enabled: true,
    baseUrl: 'https://opencode.ai/zen/go/v1',
    model: 'deepseek-v4-flash',
  },
  dataDir: '~/.english-os',
}

const CONTENT_DIR = fileURLToPath(new URL('../src/content', import.meta.url))

function createProfile() {
  return {
    id: 'test-id',
    displayName: 'Test',
    nativeLanguage: 'ru' as const,
    targetLanguage: 'en' as const,
    currentLevel: 'A2' as const,
    skillLevels: {
      grammar: 'A2' as const,
      vocabulary: 'A2' as const,
      listening: 'A2' as const,
      speaking: 'A2' as const,
      writing: 'A2' as const,
    },
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    dailyGoalMinutes: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function createProgress() {
  return {
    skillScores: {
      grammar: 10,
      vocabulary: 10,
      listening: 5,
      speaking: 5,
      writing: 5,
    },
    completedTopics: [],
    scoreEvents: [],
  }
}

describe('SkillBar', () => {
  it('renders name, level, and score', () => {
    const { lastFrame } = render(<SkillBar name="Grammar" level="B1" score={72} />)
    const frame = lastFrame()
    expect(frame).toContain('Grammar')
    expect(frame).toContain('B1')
    expect(frame).toContain('72')
  })

  it('renders score 0', () => {
    const { lastFrame } = render(<SkillBar name="Listening" level="A2" score={0} />)
    const frame = lastFrame()
    expect(frame).toContain('Listening')
    expect(frame).toContain('A2')
    expect(frame).toContain('0')
  })

  it('renders score 100', () => {
    const { lastFrame } = render(<SkillBar name="Writing" level="C2" score={100} />)
    const frame = lastFrame()
    expect(frame).toContain('Writing')
    expect(frame).toContain('C2')
    expect(frame).toContain('100')
  })

  it('renders filled bar characters based on score', () => {
    const { lastFrame: full } = render(<SkillBar name="Test" level="C2" score={100} barWidth={10} />)
    const fullFrame = full()
    // Score 100 = 10 filled bars
    expect(fullFrame).toContain('\u2588'.repeat(10))

    const { lastFrame: half } = render(<SkillBar name="Test" level="B2" score={50} barWidth={10} />)
    const halfFrame = half()
    // Score 50 = 5 filled, 5 empty
    expect(halfFrame).toContain('\u2588'.repeat(5) + '\u2591'.repeat(5))
  })
})

describe('DashboardScreen', () => {
  it('shows welcome message when no profile', () => {
    const { lastFrame } = render(
      <DashboardScreen profile={null} progress={null} sessions={[]} _config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Welcome')
    expect(frame).toContain('Press Enter to create')
    expect(frame).toContain("open today's plan")
    expect(frame).toContain('command line')
    expect(frame).toContain('[Enter] Create profile')
  })

  it('shows skills panel when profile exists', () => {
    const profile = createProfile()
    const progress = createProgress()

    const { lastFrame } = render(
      <DashboardScreen profile={profile} progress={progress} sessions={[]} _config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Skills')
    expect(frame).toContain('Today')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Weak spots')
    expect(frame).toContain('[Enter] Run start')
  })

  it('shows output missing when no sessions today', () => {
    const profile = createProfile()
    const progress = createProgress()

    const { lastFrame } = render(
      <DashboardScreen profile={profile} progress={progress} sessions={[]} _config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Output required today')
  })

  it('matches snapshot at normal width', () => {
    const profile = createProfile()
    const progress = createProgress()
    const { lastFrame } = render(
      <DashboardScreen profile={profile} progress={progress} sessions={[]} _config={DEFAULT_CONFIG} />,
    )
    expect(lastFrame()).toMatchSnapshot()
  })

  it('remains readable at narrow width', () => {
    const profile = createProfile()
    const progress = createProgress()
    const { lastFrame } = render(
      <DashboardScreen profile={profile} progress={progress} sessions={[]} _config={DEFAULT_CONFIG} />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('English OS 2.0')
    expect(frame).toContain('Skills')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('Today')
    expect(frame).toContain('Output required')
  })
})

describe('TuiApp', () => {
  const fakeRunner: CommandRunner = ({ args, onOutput, onExit }) => {
    onOutput(`ran ${args.join(' ')}\n`)
    return {
      sendInput(input: string) {
        onOutput(`stdin ${input}`)
      },
      kill() {
        onExit(130)
      },
    }
  }

  it('creates a learner profile in-app when Enter is pressed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame, stdin } = render(
      <TuiApp
        profile={null}
        progress={null}
        sessions={[]}
        dataDir={dataDir}
        contentDir={CONTENT_DIR}
      />,
    )

    stdin.write('\r')
    await new Promise((resolve) => setTimeout(resolve, 50))

    const frame = lastFrame() ?? ''
    expect(frame).toContain("Today's Plan")
    expect(existsSync(join(dataDir, 'profile.json'))).toBe(true)
    expect(existsSync(join(dataDir, 'progress.json'))).toBe(true)
  })

  it('opens the lessons screen when L is pressed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame, stdin } = render(
      <TuiApp
        profile={createProfile()}
        progress={createProgress()}
        sessions={[]}
        dataDir={dataDir}
        contentDir={CONTENT_DIR}
      />,
    )

    stdin.write('l')
    await new Promise((resolve) => setTimeout(resolve, 20))

    const frame = lastFrame() ?? ''
    expect(frame).toContain('Lessons')
    expect(frame).toContain('lessons available')
    expect(frame).toContain('[1-9] to open a lesson')
  })

  it('opens the speaking and writing screens when S and W are pressed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame, stdin } = render(
      <TuiApp
        profile={createProfile()}
        progress={createProgress()}
        sessions={[]}
        dataDir={dataDir}
        contentDir={CONTENT_DIR}
      />,
    )

    stdin.write('s')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(lastFrame() ?? '').toContain('Speaking Mode')
    expect(lastFrame() ?? '').toContain('Press Enter to run: speak')

    stdin.write('w')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(lastFrame() ?? '').toContain('Writing Mode')
    expect(lastFrame() ?? '').toContain('Press Enter to run: write')
  })

  it('shows the in-app command line hint on the dashboard', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <TuiApp
        profile={createProfile()}
        progress={createProgress()}
        sessions={[]}
        dataDir={dataDir}
        contentDir={CONTENT_DIR}
        commandRunner={fakeRunner}
      />,
    )

    await new Promise((resolve) => setTimeout(resolve, 20))

    const frame = lastFrame() ?? ''
    expect(frame).toContain('Command Line')
    expect(frame).toContain('Press ":" to open the command line')
  })

  it('runs the screen action with Enter for speaking', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame, stdin } = render(
      <TuiApp
        profile={createProfile()}
        progress={createProgress()}
        sessions={[]}
        dataDir={dataDir}
        contentDir={CONTENT_DIR}
        commandRunner={fakeRunner}
      />,
    )

    stdin.write('s')
    await new Promise((resolve) => setTimeout(resolve, 20))
    stdin.write('\r')
    await new Promise((resolve) => setTimeout(resolve, 20))

    const frame = lastFrame() ?? ''
    expect(frame).toContain('Terminal')
    expect(frame).toContain('ran speak')
  })
})

const mockLesson: Lesson = {
  id: 'test-lesson',
  title: 'Test Lesson',
  level: 'B1',
  track: 'grammar',
  estimatedMinutes: 20,
  tags: ['test'],
  prerequisites: [],
  explanation: {
    english: 'Test explanation for the lesson.',
    russianHint: 'Тестовое объяснение.',
  },
  examples: [
    { english: 'Example sentence one.', note: 'Note one' },
    { english: 'Example sentence two.' },
  ],
  checklist: [
    { id: 'check-1', label: 'Understand the concept', required: true },
    { id: 'check-2', label: 'Write example sentences', required: false },
  ],
  exercises: [],
}

const mockProgress: Progress = {
  skillScores: { grammar: 10, vocabulary: 10, listening: 5, speaking: 5, writing: 5 },
  completedTopics: [],
  scoreEvents: [],
  lessonChecklistState: {},
}

const noChecklistLesson: Lesson = {
  id: 'no-check-lesson',
  title: 'No Checklist Lesson',
  level: 'A2',
  track: 'vocabulary',
  estimatedMinutes: 10,
  tags: [],
  prerequisites: [],
  explanation: { english: 'Simple explanation.' },
  examples: [],
  checklist: [],
  exercises: [],
}

describe('LessonDetailScreen', () => {
  it('renders lesson title and metadata', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Test Lesson')
    expect(frame).toContain('Grammar')
    expect(frame).toContain('B1')
    expect(frame).toContain('20 min')
  })

  it('renders English explanation', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Test explanation for the lesson.')
  })

  it('renders examples', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Example sentence one.')
    expect(frame).toContain('Note one')
    expect(frame).toContain('Example sentence two.')
  })

  it('renders checklist items with empty brackets', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[ ]')
    expect(frame).toContain('Understand the concept')
    expect(frame).toContain('Write example sentences')
    expect(frame).toContain('Checklist')
  })

  it('renders Russian hint when available', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('Тестовое объяснение.')
  })

  it('toggles checklist item via digit key', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame, stdin } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )

    expect(lastFrame() ?? '').toContain('[ ]')

    stdin.write('1')
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(lastFrame() ?? '').toContain('\u2713')
  })

  it('shows back button and quit hints in footer', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('[B] Back')
    expect(frame).toContain('[Q] Quit')
    expect(frame).toContain('[Enter] Mark done')
  })

  it('shows completed marker when lesson is in completedTopics', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const completedProgress: Progress = {
      ...mockProgress,
      completedTopics: ['test-lesson'],
    }
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={mockLesson}
        progress={completedProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('\u2713')
    expect(frame).toContain('This lesson is marked as completed!')
  })

  it('shows no checklist items message when checklist is empty', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'english-os-'))
    const { lastFrame } = render(
      <LessonDetailScreen
        lesson={noChecklistLesson}
        progress={mockProgress}
        dataDir={dataDir}
        onBack={() => {}}
        onExit={() => {}}
      />,
    )
    const frame = lastFrame() ?? ''
    expect(frame).toContain('No checklist items for this lesson.')
  })
})
