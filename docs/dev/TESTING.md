# Testing Guide

> Last updated: 2026-05-14

This document describes the active testing workflow for English OS.

## Test stack

- `vitest` for unit, integration, and component tests
- `ink-testing-library` for screen-level TUI rendering tests
- Commander/CLI smoke checks via direct process execution

## Test discovery

`vitest.config.ts` currently includes tests from:

- `tests/**/*.test.ts`
- `tests/**/*.test.tsx`
- `src/**/*.test.ts`
- `src/**/*.test.tsx`
- `apps/**/*.test.ts`
- `apps/**/*.test.tsx`

## Primary commands

Run the full repository suite:

```bash
npm test
```

Run only the active TUI tests:

```bash
npm test -- apps/tui-app/src/screens apps/tui-app/src
```

Typecheck the TUI app:

```bash
npx tsc -p apps/tui-app/tsconfig.json --noEmit
```

Smoke-check CLI help without starting Ink interaction:

```bash
node --import tsx src/cli.tsx --help
```

## Manual TUI verification

For real keyboard behavior, run the TUI in a TTY:

```bash
node --import tsx src/cli.tsx
```

Or use the launcher helper:

```bash
npm run app
```

For isolated/manual testing without touching your real learner data:

```bash
node --import tsx src/cli.tsx --data-dir /tmp/english-os-smoke
```

Recommended smoke scenarios after changing input, navigation, or command-session logic:

1. Launch `eng`
2. Press `Enter` on onboarding and confirm `start` runs
3. Confirm the TUI returns to `navigation` mode after the command exits
4. Open the command line with `:` and run `stats` or `config`
5. Press `Tab` and confirm focus moves from content to sidebar
6. Move in the sidebar with arrows and press `Enter`
7. Confirm the selected screen opens instead of the terminal hijacking the action

## TUI screen tests

The active TUI tests live alongside the app code in `apps/tui-app/src/screens/`.

Use these wrappers depending on what the screen uses:

- `ThemeProvider` when the screen only needs theme tokens
- `FrameworkProvider` when the screen uses framework navigation or scoped input hooks
- `AppDataProvider` for all app screens
- when a screen uses focus-region hooks, enable `withRegionProvider` and `defaultRegion="content"` in the test wrapper

Typical pattern:

```tsx
import { render } from 'ink-testing-library'
import { FrameworkProvider, ScreenRegistry } from '@maivandrahmani/englishos-tui-framework'
import { AppDataProvider } from '../context/index.js'

const registry = new ScreenRegistry()
registry.register({ id: 'dashboard', title: 'Dashboard', component: () => null, sidebar: true, category: 'main' })

render(
  <FrameworkProvider
    registry={registry}
    defaultScreen="dashboard"
    withRegionProvider
    defaultRegion="content"
  >
    <AppDataProvider {...defaults()}>
      <DashboardScreen />
    </AppDataProvider>
  </FrameworkProvider>,
)
```

## Notes on Ink and automation

Ink input has a few important constraints:

- true interactive validation needs a TTY
- pipe-based launches such as `printf 'q' | node --import tsx src/cli.tsx` are not valid for full input verification because Ink raw mode is not available on piped stdin
- `node --import tsx` is a better automation entry than `npx tsx` when you only need to run a one-off command in scripts or smoke checks

## Known gap

Full integration assertions against the entire `AppShell` are less reliable than focused screen tests in `ink-testing-library`, especially when keyboard scope and screen providers are involved.

Because of that, the current verification baseline is:

1. `tsc` for type safety
2. screen-level and repo-level Vitest coverage
3. manual TTY smoke checks for real navigation and command-session behavior

## When to update this document

Update this guide whenever one of these changes:

- launch command for the TUI
- location of active TUI tests
- framework/provider wiring requirements for tests
- command-session or keyboard verification steps
