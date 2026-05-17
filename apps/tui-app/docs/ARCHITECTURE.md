# TUI Architecture

> Last updated: 2026-05-17

This document describes the current architecture of the TUI beta in `apps/tui-app/`.

## Overview

The TUI is a shell around the real English OS CLI and core engine.

It does not own separate business logic.

## Main flow

When the user runs `eng` with no subcommand:

1. `src/cli.tsx` resolves paths and loads persisted learner data.
2. The CLI loads content and app snapshot data.
3. It imports `@app/tui`.
4. `apps/tui-app/src/TuiApp.tsx` renders the TUI.

## Runtime layers

```text
src/cli.tsx
  -> bootstraps persisted state and content
  -> renders @app/tui

apps/tui-app
  -> app shell, screen registry, app context, command session wiring

src/commands + src/core
  -> application behavior, persistence, planning, scoring, review, content logic
```

## Provider stack

The current stack is:

```text
ScreenProvider
  -> FrameworkProvider
    -> AppDataProvider
```

Keep command-session hooks below framework providers.

## App responsibilities

The TUI owns:

- app shell composition
- screen registry
- screen rendering
- in-memory app snapshot
- embedded command-session wiring
- refresh after command completion

The TUI does not own:

- planner logic
- scoring logic
- review logic
- storage rules
- content validation rules

## Embedded command console

The command area runs real CLI commands through `apps/tui-app/src/commandRunner.ts`.

Flow:

1. user opens command mode
2. command is executed with the same data dir
3. stdout and stderr stream into the terminal screen
4. app refreshes state from disk after process exit
5. mode returns to navigation

## Screen set

Current registered screens:

- dashboard
- plan
- lessons
- lesson-detail
- stats
- review
- speak
- write
- config
- log
- mode
- terminal

## Guardrails

- keep `src/core/` and `src/commands/` as the behavioral source of truth
- do not recreate `src/tui/`
- do not reintroduce framework source code into this repo
- import framework APIs only from `runeframe`
- treat this app as a documented beta/reference frontend
