# Active TUI Checklist

> Last updated: 2026-05-14
> Backend intelligence layer: complete and frozen by default
> Active frontend package: `apps/tui-app`
> External framework package: `@maivandrahmani/englishos-tui-framework@^0.2.0`

This file is the active engineering checklist for the current repository state. It replaces the old migration-era task list that assumed the framework still lived inside this repo.

## Current baseline

### Done

- [x] Local TUI framework sources removed from this repo
- [x] Old `src/tui/` implementation removed from this repo
- [x] CLI default action renders the new TUI from `apps/tui-app`
- [x] Real app data is loaded into the TUI at startup
- [x] Core screen set is rebuilt in `apps/tui-app/src/screens/`
- [x] Screen registry is active and sidebar-driven
- [x] Embedded command console runs the real CLI with the active data dir
- [x] Terminal output is shown inside `TerminalScreen`
- [x] Process completion refreshes app data from disk
- [x] Process mode now returns automatically to navigation mode after command exit
- [x] Sidebar arrow navigation + `Enter` opens the selected screen correctly
- [x] Local app-specific `CommandBar` implementation removed in favor of framework `CommandBar`
- [x] TUI launch helpers exist: `npm run app`, `bin/eng-app`, `eng.command`

### Active screen set

- [x] Dashboard
- [x] Plan
- [x] Lessons
- [x] Lesson Detail
- [x] Stats
- [x] Review
- [x] Speak
- [x] Write
- [x] Config
- [x] Log
- [x] Mode
- [x] Terminal

## Active architecture invariants

Keep these true unless intentionally changing the architecture:

- [x] `apps/tui-app` remains the only in-repo TUI application package
- [x] framework code is consumed from npm, not copied locally
- [x] framework imports come only from `@maivandrahmani/englishos-tui-framework`
- [x] `src/core/` and `src/commands/` remain the behavioral source of truth
- [x] embedded commands are executed through `apps/tui-app/src/commandRunner.ts`
- [x] TUI refreshes from persisted JSON after command exit
- [x] command-session hooks run below framework providers
- [x] explicit `ScreenProvider -> FrameworkProvider` layering is preserved until upstream framework behavior changes

## Verification checklist for TUI work

Run these for any meaningful TUI change:

- [ ] `npx tsc -p apps/tui-app/tsconfig.json --noEmit`
- [ ] `npm test -- apps/tui-app/src/screens apps/tui-app/src`
- [ ] `npm test` when shared behavior changed
- [ ] manual TTY smoke when keyboard, focus, navigation, or process behavior changed

Suggested manual TTY smoke flow:

- [ ] launch `node --import tsx src/cli.tsx --data-dir /tmp/english-os-smoke`
- [ ] press `Enter` on onboarding and verify `start` runs
- [ ] verify mode returns to `navigation` after command exit
- [ ] open `:` and run another command such as `stats` or `config`
- [ ] move in the sidebar with arrows and press `Enter`
- [ ] verify the selected screen opens instead of the terminal hijacking the action

## Open backlog

These are the main unfinished areas that still make sense from the current baseline.

### App backlog

- [ ] Add V2-facing feature screens if the product still wants them inside the TUI:
  - Content Packs
  - Curriculum
  - Concept Graph
  - Standards
  - Templates
  - Practice
  - Author
  - Weak Spots
  - Analytics
- [ ] Tighten `apps/tui-app` typing, especially around `lessons`, `config`, and `aiFeedback`
- [ ] Add more reusable app-level test helpers for screen wrappers and default app data

### Framework follow-up backlog

These are not in-repo framework tasks, but they are relevant when touching the integration:

- [ ] Upstream the current `ScreenProvider` requirement so `FrameworkProvider` can own that layering itself
- [ ] Add stronger framework-level guidance or helpers for embedded process-driven command consoles
- [ ] Revisit whether full-app integration tests can be made reliable in `ink-testing-library`

### Docs backlog

- [ ] Keep `docs/dev/ARCHITECTURE.md` aligned with the active provider stack and command flow
- [ ] Keep `docs/dev/TESTING.md` aligned with the real verification workflow
- [ ] Keep `docs/dev/TUI_FRAMEWORK_NPM.md` aligned with the currently published framework version
- [ ] Keep agent bootstrap docs aligned with the actual repo layout

## Commit policy for this repo

When work spans multiple concerns, prefer multiple commits instead of one large commit:

- architecture migration / code movement
- behavior fixes
- docs sync

This makes it much easier to review, revert, or cherry-pick later.
