# TUI Testing

> Last updated: 2026-05-17

This document describes the testing workflow for the TUI beta.

## Goal

The goal is stability and regression prevention, not proving production readiness.

## Main commands

Run TUI-focused tests:

```bash
npm test -- apps/tui-app/src/screens apps/tui-app/src
```

Typecheck the TUI app:

```bash
npx tsc -p apps/tui-app/tsconfig.json --noEmit
```

Run the full repository suite when shared behavior changed:

```bash
npm test
```

## Manual TTY smoke

Use a real TTY:

```bash
node --import tsx src/cli.tsx --data-dir /tmp/english-os-smoke
```

Recommended smoke flow:

1. Launch `eng`
2. Press `Enter` on onboarding if needed
3. Open `:` and run `stats` or `config`
4. Press `Tab` and move focus to the sidebar
5. Use arrows and `Enter` to navigate
6. Confirm the selected screen opens cleanly
7. Confirm command completion returns to navigation mode

## Test placement

TUI screen tests live alongside the app code in `apps/tui-app/src/screens/`.

## Update this doc when

- TUI launch commands change
- test locations change
- provider wiring changes
- keyboard or command-session behavior changes
