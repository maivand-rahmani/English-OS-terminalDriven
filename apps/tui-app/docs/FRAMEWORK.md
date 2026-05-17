# TUI Framework

> Last updated: 2026-05-17

The TUI beta consumes its framework from npm.

## Package

- package: `runeframe`
- active dependency: `0.4.6`

## Rules

- import framework APIs only from `runeframe`
- do not import internals
- do not copy framework sources into this repo
- prefer upstream fixes and then dependency bumps

## Current wiring

```text
ScreenProvider
  -> FrameworkProvider
    -> AppDataProvider
      -> app shell and screens
```

Important detail:

The app currently keeps `ScreenProvider` above `FrameworkProvider` because the published framework still expects screen context before some navigation hooks run.

## Features used

The TUI currently relies on the framework for:

- app shell layout
- screen registry and rendering
- sidebar navigation
- focus regions
- scoped keyboard input
- command session state
- process output rendering
- shared UI primitives
