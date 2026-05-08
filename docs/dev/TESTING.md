# Testing Guide

This document explains how to test English OS. The test suite covers unit tests, component tests, integration tests, and CLI smoke tests.

## Test Stack

| Tool | Purpose |
|------|---------|
| **Vitest** | Unit and integration test runner |
| **ink-testing-library** | Render and test Ink components |
| **execa** | Run CLI commands in tests |
| **mock-stdin** | Simulate user input in interactive tests |

## Configuration

Tests are configured in `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
})
```

Test files should be placed in the `tests/` directory with `.test.ts` or `.test.tsx` extensions.

## Running Tests

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Specific Test File

```bash
npx vitest run tests/scoring.test.ts
```

### Run Tests Matching Pattern

```bash
npx vitest run --reporter=verbose --testNamePattern="scoring"
```

## Test Organization

Organize tests to match the source structure:

```
tests/
  core/
    storage/
      jsonStore.test.ts
    progress/
      scoring.test.ts
      completion.test.ts
    content/
      validate.test.ts
    planner/
      dailyPlan.test.ts
  tui/
    components/
      SkillBar.test.tsx
    screens/
      DashboardScreen.test.tsx
  integration/
    lesson-flow.test.ts
  cli/
    commands.test.ts
```

## Unit Tests

Unit tests cover pure functions in the Core layer. They should not touch the file system, network, or terminal.

### Testing Scoring Functions

```typescript
// tests/core/progress/scoring.test.ts
import { describe, it, expect } from 'vitest'
import { applyDelta, recordExerciseAttempt } from '../../../src/core/progress/scoring.js'
import type { Progress } from '../../../src/core/schemas/progress.js'

describe('applyDelta', () => {
  it('should add positive delta to score', () => {
    expect(applyDelta(50, 5)).toBe(55)
  })

  it('should subtract negative delta from score', () => {
    expect(applyDelta(50, -3)).toBe(47)
  })

  it('should clamp to maximum of 100', () => {
    expect(applyDelta(98, 5)).toBe(100)
  })

  it('should clamp to minimum of 0', () => {
    expect(applyDelta(2, -5)).toBe(0)
  })
})

describe('recordExerciseAttempt', () => {
  const baseProgress: Progress = {
    skillScores: {
      grammar: 50,
      vocabulary: 50,
      listening: 50,
      speaking: 50,
      writing: 50,
    },
    scoreEvents: [],
    completedTopics: [],
    studyStreak: 5,
  }

  it('should increase score for correct answer', () => {
    const result = recordExerciseAttempt(baseProgress, true, 'grammar')
    expect(result.skillScores.grammar).toBe(52)
    expect(result.scoreEvents).toHaveLength(1)
    expect(result.scoreEvents[0].delta).toBe(2)
  })

  it('should decrease score for incorrect answer', () => {
    const result = recordExerciseAttempt(baseProgress, false, 'grammar')
    expect(result.skillScores.grammar).toBe(49)
    expect(result.scoreEvents[0].delta).toBe(-1)
  })
})
```

### Testing Content Validation

```typescript
// tests/core/content/validate.test.ts
import { describe, it, expect } from 'vitest'
import { validateLesson, validateManifest } from '../../../src/core/content/validate.js'

describe('validateLesson', () => {
  it('should validate a correct lesson', () => {
    const lesson = {
      id: 'test-lesson',
      title: 'Test Lesson',
      level: 'B1',
      track: 'grammar',
      estimatedMinutes: 20,
      tags: ['test'],
      prerequisites: [],
      explanation: { english: 'Test explanation' },
      examples: [],
      checklist: [],
      exercises: [],
    }

    const result = validateLesson(lesson)
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('should reject lesson with missing required fields', () => {
    const lesson = {
      id: 'test-lesson',
      // missing title, level, etc.
    }

    const result = validateLesson(lesson)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('should reject invalid CEFR level', () => {
    const lesson = {
      id: 'test-lesson',
      title: 'Test',
      level: 'D1',  // Invalid
      track: 'grammar',
      // ... other fields
    }

    const result = validateLesson(lesson)
    expect(result.valid).toBe(false)
  })
})
```

### Testing Daily Plan Generation

```typescript
// tests/core/planner/dailyPlan.test.ts
import { describe, it, expect } from 'vitest'
import { generateDailyPlan } from '../../../src/core/planner/generate.js'
import type { LearnerProfile } from '../../../src/core/schemas/profile.js'
import type { Progress } from '../../../src/core/schemas/progress.js'

describe('generateDailyPlan', () => {
  const profile: LearnerProfile = {
    id: 'test-user',
    displayName: 'Test User',
    nativeLanguage: 'ru',
    targetLanguage: 'en',
    currentLevel: 'B1',
    skillLevels: {
      grammar: 'B1',
      vocabulary: 'B1',
      listening: 'A2',
      speaking: 'A2',
      writing: 'A2',
    },
    skillScores: {
      grammar: 65,
      vocabulary: 60,
      listening: 35,
      speaking: 30,
      writing: 40,
    },
    dailyGoalMinutes: 60,
  }

  const progress: Progress = {
    skillScores: profile.skillScores,
    scoreEvents: [],
    completedTopics: [],
    studyStreak: 3,
  }

  it('should include all five skill areas', () => {
    const plan = generateDailyPlan(profile, progress, [])
    
    expect(plan.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ track: 'grammar' }),
        expect.objectContaining({ track: 'vocabulary' }),
        expect.objectContaining({ track: 'listening' }),
        expect.objectContaining({ track: 'speaking' }),
        expect.objectContaining({ track: 'writing' }),
      ])
    )
  })

  it('should prioritize weakest skill', () => {
    const plan = generateDailyPlan(profile, progress, [])
    
    // Speaking has lowest score (30), should be early in plan
    const speakingTask = plan.tasks.find(t => t.track === 'speaking')
    expect(speakingTask).toBeDefined()
    expect(plan.tasks.indexOf(speakingTask!)).toBeLessThan(3)
  })

  it('should include an output task', () => {
    const plan = generateDailyPlan(profile, progress, [])
    
    const outputTask = plan.tasks.find(t => 
      t.type === 'speaking' || t.type === 'writing'
    )
    expect(outputTask).toBeDefined()
  })
})
```

## Component Tests

Test Ink components using `ink-testing-library`.

### Testing SkillBar Component

```typescript
// tests/tui/components/SkillBar.test.tsx
import React from 'react'
import { render } from 'ink-testing-library'
import { describe, it, expect } from 'vitest'
import { SkillBar } from '../../../src/tui/components/SkillBar.js'

describe('SkillBar', () => {
  it('should render skill name and score', () => {
    const { lastFrame } = render(
      <SkillBar skill="grammar" level="B1" score={72} />
    )
    
    expect(lastFrame()).toContain('Grammar')
    expect(lastFrame()).toContain('B1')
    expect(lastFrame()).toContain('72')
  })

  it('should render progress bar', () => {
    const { lastFrame } = render(
      <SkillBar skill="grammar" level="B1" score={72} />
    )
    
    // Bar should have approximately 72% filled
    expect(lastFrame()).toMatch(/[█▓░]/)
  })

  it('should clamp score to 0-100', () => {
    const { lastFrame: lowFrame } = render(
      <SkillBar skill="grammar" level="A2" score={-10} />
    )
    expect(lowFrame()).toContain('0')

    const { lastFrame: highFrame } = render(
      <SkillBar skill="grammar" level="C2" score={150} />
    )
    expect(highFrame()).toContain('100')
  })
})
```

### Testing Dashboard Screen

```typescript
// tests/tui/screens/DashboardScreen.test.tsx
import React from 'react'
import { render, waitFor } from 'ink-testing-library'
import { describe, it, expect, vi } from 'vitest'
import { DashboardScreen } from '../../../src/tui/screens/DashboardScreen.js'

// Mock dependencies
vi.mock('../../../src/core/storage/jsonStore.js', () => ({
  loadProfile: vi.fn(() => Promise.resolve({
    displayName: 'Test User',
    currentLevel: 'B1',
    skillScores: {
      grammar: 70,
      vocabulary: 65,
      listening: 50,
      speaking: 45,
      writing: 55,
    },
  })),
  loadProgress: vi.fn(() => Promise.resolve({
    studyStreak: 5,
    completedTopics: [],
  })),
}))

describe('DashboardScreen', () => {
  it('should display welcome message', async () => {
    const { lastFrame } = render(<DashboardScreen />)
    
    await waitFor(() => {
      expect(lastFrame()).toContain('English OS 2.0')
    })
  })

  it('should show all five skills', async () => {
    const { lastFrame } = render(<DashboardScreen />)
    
    await waitFor(() => {
      const frame = lastFrame()
      expect(frame).toContain('Grammar')
      expect(frame).toContain('Vocabulary')
      expect(frame).toContain('Listening')
      expect(frame).toContain('Speaking')
      expect(frame).toContain('Writing')
    })
  })

  it('should display current streak', async () => {
    const { lastFrame } = render(<DashboardScreen />)
    
    await waitFor(() => {
      expect(lastFrame()).toContain('5')
      expect(lastFrame()).toMatch(/streak|days/i)
    })
  })
})
```

## Integration Tests

Integration tests verify that multiple layers work together correctly.

### Testing Lesson Flow

```typescript
// tests/integration/lesson-flow.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { execa } from 'execa'
import { mkdtempSync, writeFileSync, mkdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

// Create temporary test content pack
function createTestPack(): string {
  const tmpDir = mkdtempSync(join(tmpdir(), 'english-os-test-'))
  const packDir = join(tmpDir, 'test-pack')
  mkdirSync(packDir, { recursive: true })
  mkdirSync(join(packDir, 'lessons', 'grammar'), { recursive: true })
  
  // Write manifest
  writeFileSync(
    join(packDir, 'manifest.json'),
    JSON.stringify({
      id: 'test-pack',
      name: 'Test Pack',
      version: '1.0.0',
      description: 'Test lessons',
      levels: ['A2'],
      tracks: ['grammar'],
      lessonCount: 1,
      minAppVersion: '1.0.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  )
  
  // Write a test lesson
  writeFileSync(
    join(packDir, 'lessons', 'grammar', 'a2-test.json'),
    JSON.stringify({
      id: 'a2-test',
      title: 'Test Grammar',
      level: 'A2',
      track: 'grammar',
      estimatedMinutes: 10,
      tags: ['test'],
      prerequisites: [],
      explanation: { english: 'Test explanation' },
      examples: [{ english: 'Test example' }],
      checklist: [
        { id: 'c1', label: 'Test item', required: true }
      ],
      exercises: [
        {
          id: 'ex1',
          type: 'fill-blank',
          prompt: 'Test: I ___ go.',
          answer: 'will',
        }
      ],
    })
  )
  
  return packDir
}

describe('Lesson Flow', () => {
  let testPackPath: string
  
  beforeEach(() => {
    testPackPath = createTestPack()
  })

  it('should validate test content pack', async () => {
    const { stdout } = await execa('node', [
      './dist/cli.js',
      'content',
      'validate',
      testPackPath
    ])
    
    expect(stdout).toContain('valid')
  })

  it('should import and list test pack', async () => {
    // Import pack
    await execa('node', [
      './dist/cli.js',
      'content',
      'import',
      testPackPath
    ])
    
    // List packs
    const { stdout } = await execa('node', [
      './dist/cli.js',
      'content',
      'list'
    ])
    
    expect(stdout).toContain('test-pack')
  })
})
```

## CLI Smoke Tests

Smoke tests verify that CLI commands work end-to-end.

### Basic CLI Tests

```typescript
// tests/cli/commands.test.ts
import { describe, it, expect } from 'vitest'
import { execa } from 'execa'

describe('CLI Commands', () => {
  it('should show help', async () => {
    const { stdout } = await execa('node', ['./dist/cli.js', '--help'])
    
    expect(stdout).toContain('English OS')
    expect(stdout).toContain('Commands')
  })

  it('should show version', async () => {
    const { stdout } = await execa('node', ['./dist/cli.js', '--version'])
    
    expect(stdout).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('should show stats command help', async () => {
    const { stdout } = await execa('node', [
      './dist/cli.js',
      'stats',
      '--help'
    ])
    
    expect(stdout).toContain('stats')
  })
})
```

## Mocking Guidelines

### Mock External Dependencies

```typescript
// Mock file system
vi.mock('fs/promises', () => ({
  readFile: vi.fn(),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
}))

// Mock AI provider
vi.mock('../../core/ai/provider.js', () => ({
  createEnglishModel: vi.fn(),
  isAiConfigured: vi.fn(() => false),
  isAiAvailable: vi.fn(() => false),
}))

// Mock date-fns
vi.mock('date-fns', () => ({
  format: vi.fn((date) => '2026-05-05'),
  differenceInDays: vi.fn(() => 1),
}))
```

### Mock Storage for Tests

```typescript
// tests/helpers/mockStorage.ts
import { vi } from 'vitest'

export function mockStorage() {
  const mockData = new Map<string, unknown>()
  
  vi.mock('../../core/storage/jsonStore.js', () => ({
    loadJson: vi.fn((filename: string) => {
      return Promise.resolve(mockData.get(filename) ?? null)
    }),
    saveJson: vi.fn((filename: string, data: unknown) => {
      mockData.set(filename, data)
      return Promise.resolve()
    }),
    ensureDataDir: vi.fn(() => Promise.resolve()),
  }))
  
  return {
    setData: (filename: string, data: unknown) => {
      mockData.set(filename, data)
    },
    getData: (filename: string) => mockData.get(filename),
    clear: () => mockData.clear(),
  }
}
```

## Test Data Fixtures

Create reusable test data:

```typescript
// tests/fixtures/data.ts
import type { LearnerProfile } from '../../src/core/schemas/profile.js'
import type { Progress } from '../../src/core/schemas/progress.js'
import type { Lesson } from '../../src/core/content/schemas.js'

export const mockProfile: LearnerProfile = {
  id: 'test-user',
  displayName: 'Test User',
  nativeLanguage: 'ru',
  targetLanguage: 'en',
  currentLevel: 'B1',
  skillLevels: {
    grammar: 'B1',
    vocabulary: 'B1',
    listening: 'A2',
    speaking: 'A2',
    writing: 'A2',
  },
  skillScores: {
    grammar: 65,
    vocabulary: 60,
    listening: 35,
    speaking: 30,
    writing: 40,
  },
  dailyGoalMinutes: 60,
}

export const mockProgress: Progress = {
  skillScores: mockProfile.skillScores,
  scoreEvents: [],
  completedTopics: [],
  studyStreak: 3,
}

export const mockLesson: Lesson = {
  id: 'b1-present-perfect',
  title: 'Present Perfect',
  level: 'B1',
  track: 'grammar',
  estimatedMinutes: 25,
  tags: ['tenses'],
  prerequisites: [],
  explanation: {
    english: 'Use Present Perfect for past actions with present relevance',
  },
  examples: [
    { english: 'I have lived here for 3 years' },
  ],
  checklist: [
    { id: 'c1', label: 'Understand structure', required: true },
  ],
  exercises: [
    {
      id: 'ex1',
      type: 'fill-blank',
      prompt: 'I _____ (live) here since 2020',
      answer: 'have lived',
    },
  ],
}
```

## Testing Best Practices

### DO

- Test one behavior per test case
- Use descriptive test names
- Mock external dependencies
- Clean up after tests
- Use fixtures for complex data
- Test edge cases (empty input, invalid data)
- Test error paths
- Keep tests fast (avoid real I/O)

### DO NOT

- Test implementation details
- Make real network requests
- Write to the real file system
- Share mutable state between tests
- Test third-party libraries
- Write tests that depend on each other

## Test Coverage

Aim for high coverage in these areas:

- **Scoring logic** - 100% coverage
- **Validation** - 100% coverage
- **Storage** - 90%+ coverage
- **Planning** - 90%+ coverage
- **TUI components** - 70%+ coverage
- **CLI commands** - 60%+ coverage (smoke tests)

Run coverage report:

```bash
npx vitest run --coverage
```

## Continuous Integration

Add to your CI pipeline:

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

## Debugging Tests

### Verbose Output

```bash
npx vitest run --reporter=verbose
```

### Run Single Test

```bash
npx vitest run tests/scoring.test.ts -t "should increase score"
```

### Debug Mode

```bash
npx vitest run --inspect-brk
```

Then attach debugger at `chrome://inspect`.

### Log During Tests

```typescript
it('should debug something', () => {
  const result = someFunction()
  console.log('Result:', result)  // Shows in test output
  expect(result).toBeDefined()
})
```
