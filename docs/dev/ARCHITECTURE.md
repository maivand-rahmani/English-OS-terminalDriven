# Architecture

> Last updated: 2026-05-14

This document describes the active architecture of English OS.

## Overview

English OS is a terminal-native TypeScript application. The same command modules power two user experiences:

1. Direct CLI commands such as `eng start`, `eng review`, and `eng stats`
2. A full-screen Ink TUI launched by running `eng` with no subcommand

The repo no longer contains a local TUI framework package or the old `src/tui/` app. The active TUI lives in `apps/tui-app/` and consumes the published npm package `@maivandrahmani/englishos-tui-framework`.

## Repo Layout

```text
src/
  cli.tsx                 Commander entry point
  commands/               CLI command handlers
  core/                   Business logic, storage, content, planning, stats

apps/
  tui-app/
    src/
      TuiApp.tsx          Active TUI application shell and command session wiring
      registry.ts         Screen registry
      context/            App data context
      screens/            Active TUI screens + tests
      commandRunner.ts    App-level process runner for embedded commands

bin/
  eng-app                 macOS launcher helper

eng.command               Double-click launcher for macOS
```

## Runtime Layers

```text
CLI entry (`src/cli.tsx`)
  -> loads persisted learner data and content
  -> renders `@app/tui` when no subcommand is given

TUI app (`apps/tui-app`)
  -> composes providers, app shell, registry, screen rendering, embedded command console

Core modules (`src/core`)
  -> planning, scoring, review, content registry, storage helpers, analytics primitives

Storage + content (`src/core/storage`, `src/content`, data dir)
  -> JSON persistence and installed lesson packs
```

## Default Launch Flow

When the user runs `eng` with no subcommand:

1. `src/cli.tsx` resolves `dataDir` and `contentDir`
2. It loads persisted data from disk:
   - `profile.json`
   - `progress.json`
   - `sessions.json`
   - `mistakes.json`
   - `plan.json`
   - `config.json`
   - `ai-feedback.json`
3. It initializes the content registry and collects available lessons
4. It dynamically imports Ink and `@app/tui`
5. It builds a `ScreenRegistry` and renders `TuiApp`

This keeps CLI startup lightweight and ensures the TUI starts from real persisted data instead of placeholders.

## TUI Architecture

### Framework split

The reusable framework is external:

- npm package: `@maivandrahmani/englishos-tui-framework`
- current app dependency: `^0.2.0`
- local `packages/tui-framework/` sources have been removed from this repo

The framework provides:

- `FrameworkProvider`
- `ScreenProvider` and `ScreenRenderer`
- `AppShell`, `TopBar`, `Sidebar`, `StatusBar`
- navigation hooks
- scoped keyboard input hooks
- `useCommandSession`, `CommandBar`, `ProcessOutputPanel`
- design-system primitives such as `Panel`, `Badge`, `EmptyState`, `Table`, `List`

### App composition

`apps/tui-app/src/TuiApp.tsx` is the active TUI entry.

It is responsible for:

- holding the current in-memory app snapshot
- refreshing data from disk after embedded commands finish
- composing the framework providers and app providers
- wiring the embedded command session to the same CLI binary
- translating global hotkeys into navigation or command execution

Active provider structure:

```text
ScreenProvider
  -> FrameworkProvider
    -> AppDataProvider
      -> AppShellWithNav
      -> CommandBar (when command/process mode is active)
```

Note: the app currently keeps an explicit `ScreenProvider` above `FrameworkProvider` because the published framework still expects screen context to exist before navigation hooks are used.

### App data context

`apps/tui-app/src/context/AppDataProvider.tsx` exposes shared state to screens:

- profile
- progress
- sessions
- mistakes
- plan
- lessons
- config
- AI feedback
- weekly stats
- mistake patterns
- terminal output/status metadata
- selected lesson id

Screens consume this context directly instead of receiving large prop chains.

### Screen registry

`apps/tui-app/src/registry.ts` registers the current screen set:

- `dashboard`
- `plan`
- `lessons`
- `lesson-detail`
- `stats`
- `review`
- `speak`
- `write`
- `config`
- `log`
- `mode`
- `terminal`

The sidebar-visible screens are grouped into `main`, `learning`, and `system` categories.

### Embedded command console

The TUI command line is not a fake terminal. It runs real CLI commands through `apps/tui-app/src/commandRunner.ts`.

Flow:

1. `useCommandSession()` enters `command` mode
2. the user submits a command such as `start`, `stats`, or `review --interactive`
3. `createCliProcessRunner()` spawns the project CLI with the same `--data-dir`
4. stdout/stderr stream into `TerminalScreen`
5. on exit, `TuiApp` refreshes profile/progress/sessions/mistakes/plan/config/feedback/lessons from disk
6. the TUI returns to `navigation` mode automatically

This keeps CLI and TUI behavior aligned: the TUI is a shell around the same command engine, not a separate implementation.

## Current Interaction Model

Global navigation is handled in `AppShellWithNav`.

Primary behaviors:

- `:` opens the command line
- `q` quits
- `Esc` goes back or returns to dashboard
- hotkeys `d p l t r s w c g m x` navigate to major screens
- `Enter` on a screen runs its primary command
- `Enter` after moving the sidebar focus opens the selected sidebar item instead of forcing the primary command
- command completion automatically returns from `process` mode to `navigation`

## Source of Truth Boundaries

### CLI and core

`src/commands/` and `src/core/` remain the source of truth for application behavior.

The TUI should:

- render data
- launch existing commands
- refresh after command completion

The TUI should not duplicate backend logic that already exists in the command or core layers.

### Storage

All persisted learner data still lives in the local data directory, typically `~/.english-os/`.

The TUI reads from that data indirectly via the CLI bootstrap and app refresh helpers. Command execution writes through the existing storage/core modules.

## Testing Boundary

Current verification is split into:

- full repo tests with Vitest
- `apps/tui-app` screen tests with `ink-testing-library`
- TTY smoke checks for real keyboard/input behavior

See `docs/dev/TESTING.md` for the active workflow.

## Guardrails

- Do not recreate `src/tui/`
- Do not recreate `packages/tui-framework/` in this repo
- Import the framework only from `@maivandrahmani/englishos-tui-framework`
- Keep command-session hooks below the framework providers
- Treat `src/core/` and `src/commands/` as the behavioral source of truth unless a real bug requires backend changes
