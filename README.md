# English OS

English OS is a terminal-native English learning system built around one idea: the same real command engine should power both direct CLI usage and a full-screen TUI.

It is not a demo shell around fake data. It loads real learner state from disk, runs real commands, imports real content packs, tracks progress locally, and supports structured daily practice across grammar, vocabulary, listening, speaking, and writing.

## What it is

English OS combines:

- a CLI for planning, lessons, practice, stats, review, logging, curriculum validation, and content management
- a full-screen Ink TUI launched with `eng`
- a local JSON-backed learner profile and progress store
- installable content packs with lessons and resources
- an adaptive curriculum foundation for A2-C2 learning

The product is designed to stay useful even if you never open the TUI. The TUI is a shell around the same command/core system, not a separate app with duplicated logic.

## Core experience

The active learner experience is built around five tracks:

- `grammar`
- `vocabulary`
- `listening`
- `speaking`
- `writing`

Current shipped flows include:

- generate or refresh today’s study plan
- browse installed lessons by level and track
- open lesson details with checklist-based study flow
- run practice for a specific or weakest skill
- do speaking and writing tasks
- log study sessions
- review mistakes
- inspect stats and weekly momentum
- manage content packs

## Current status

The repo is in an active but usable state:

- the CLI is functional
- the TUI in `apps/tui-app` is the shipped frontend
- the TUI framework is consumed from npm via `@maivandrahmani/englishos-tui-framework`
- adaptive curriculum and master-pack foundations exist
- the repo includes a full `master-pack` content baseline

The best current references for the actual project shape are:

- [Architecture](docs/dev/ARCHITECTURE.md)
- [Testing](docs/dev/TESTING.md)
- [Design rules](docs/development_docs/DESIGN.md)
- [Active checklist](docs/development_docs/CHECKLIST.md)

## Quick start

### Requirements

- Node.js 18+
- npm

### Install

```bash
npm install
```

### Run the CLI

```bash
npm run dev -- --help
```

### Launch the TUI

```bash
npm run dev --
```

Or on macOS:

```bash
npm run app
```

### Build

```bash
npm run build
```

### Optional global command

```bash
npm link
eng --help
```

## First-run workflow

A practical first-run flow looks like this:

1. Install dependencies
2. Import the master pack
3. Generate today’s plan
4. Open the TUI or use direct commands

Example:

```bash
npm run dev -- --data-dir .tmp-english content import src/content/master-pack
npm run dev -- --data-dir .tmp-english start
npm run dev -- --data-dir .tmp-english
```

## Common commands

### Open the app

```bash
eng
```

Launches the full-screen TUI.

### Generate today’s plan

```bash
eng start
eng start --refresh
```

### Open a lesson directly

```bash
eng lesson <lesson-id>
```

### Practice

```bash
eng practice
eng practice grammar
eng practice listening
```

### Speaking and writing

```bash
eng speak
eng write
```

### Review and stats

```bash
eng review
eng stats
```

### Log a study session

```bash
eng log --minutes 30 --tracks grammar,speaking
```

### Content packs

```bash
eng content list
eng content validate <path>
eng content import <path>
eng content info <pack-id>
```

### Curriculum tools

```bash
eng curriculum validate
```

## TUI behavior

The active TUI is keyboard-first.

Important current behavior:

- `:` opens the embedded command line
- `q` quits
- `Esc` goes back
- `Tab` switches focus between content and sidebar
- when content is focused, arrows and `Enter` belong to the active screen
- when the sidebar is focused, arrows and `Enter` belong to the sidebar
- hotkeys `d p l t r s w c g m x` jump to major screens

The sidebar behavior is powered by the framework region model in `@maivandrahmani/englishos-tui-framework@^0.3.1`.

## AI configuration

AI feedback is optional.

Set environment variables if you want speaking/writing feedback:

```bash
export ENGLISH_OS_API_KEY="your-api-key"
export ENGLISH_OS_AI_BASE_URL="https://opencode.ai/zen/go/v1"
export ENGLISH_OS_AI_MODEL="deepseek-v4-flash"
```

You can inspect the active configuration with:

```bash
eng config
```

## Data model

Learner data is stored locally in a data directory, typically `~/.english-os`.

Important files include:

- `profile.json`
- `progress.json`
- `sessions.json`
- `mistakes.json`
- `plan.json`
- `config.json`
- `ai-feedback.json`
- installed content under the resolved content directory

For safe testing, use a temporary data directory:

```bash
npm run dev -- --data-dir .tmp-english
```

## Repo layout

```text
src/
  cli.tsx                 Commander entry point
  commands/               CLI commands
  core/                   Storage, planning, content, stats, progress, analytics

apps/
  tui-app/
    src/
      TuiApp.tsx          Active TUI shell
      registry.ts         Screen registry
      context/            Shared app data context
      screens/            TUI screens and tests
      commandRunner.ts    Embedded CLI process runner

docs/
  dev/                    Architecture, testing, framework notes
  development_docs/       Active design/checklist docs

src/content/
  master-pack/            Installed/importable learning pack baseline
```

## Development workflow

### Typecheck

```bash
npm run typecheck
```

### Run tests

```bash
npm test
```

### Run focused TUI tests

```bash
npx vitest run apps/tui-app/src/TuiApp.test.tsx \
  apps/tui-app/src/screens/LessonsScreen.test.tsx \
  apps/tui-app/src/screens/LessonDetailScreen.test.tsx \
  apps/tui-app/src/screens/ModeScreen.test.tsx
```

### Manual TUI smoke

For real keyboard behavior, use a real TTY:

```bash
node --import tsx src/cli.tsx --data-dir /tmp/english-os-smoke
```

Recommended smoke flow:

1. Launch `eng`
2. Press `Enter` on onboarding if needed
3. Open `:` and run `stats`
4. Press `Tab` to move focus to the sidebar
5. Use arrows and `Enter` to navigate
6. Confirm the selected screen opens cleanly

## Documentation map

- [Architecture](docs/dev/ARCHITECTURE.md)
- [Testing](docs/dev/TESTING.md)
- [TUI framework usage](docs/dev/TUI_FRAMEWORK_NPM.md)
- [Active design rules](docs/development_docs/DESIGN.md)
- [Active checklist](docs/development_docs/CHECKLIST.md)

## Notes

- This repo intentionally keeps the TUI framework out of the repo source tree and consumes it from npm.
- If a TUI framework bug appears, the preferred path is to fix it upstream and then bump the package here.
- The current README is meant to describe the actual shipped repo state, not an aspirational product vision.
