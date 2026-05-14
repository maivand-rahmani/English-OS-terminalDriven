# Active TUI Design Rules

> Last updated: 2026-05-14
> Active frontend package: `apps/tui-app`
> External framework package: `@maivandrahmani/englishos-tui-framework@^0.3.1`

This document describes the design and UX rules for the shipped English OS TUI.

It replaces the older V3 concept doc that described aspirational components and layouts which do not exist in the current app.

## 1. Product shape

The active TUI is a terminal-native shell around the real English OS CLI.

That means:

- screens render persisted learner data
- the command line runs real CLI commands
- process output is visible inside the TUI
- the app refreshes from disk after commands finish

The TUI is not allowed to drift into a separate fake frontend with demo-only behavior.

## 2. Layout contract

The active shell is composed in `apps/tui-app/src/TuiApp.tsx`.

Current structure:

```text
TopBar
Sidebar | Screen content
StatusBar
CommandBar (only in command/process mode)
```

Rules:

- keep the shell compact and readable at standard terminal widths
- prefer one primary content column; use a second panel only when it clearly improves scanning
- avoid decorative ASCII art and oversized headers
- status and shortcut guidance should stay in shared shell chrome, not be duplicated per screen

## 3. Provider and framework contract

The current provider stack is:

```text
ScreenProvider
  -> FrameworkProvider
    -> AppDataProvider
```

Rules:

- do not move command-session hooks above framework providers
- preserve explicit `ScreenProvider -> FrameworkProvider` layering until the framework contract changes upstream
- import framework APIs only from `@maivandrahmani/englishos-tui-framework`
- do not reintroduce local framework sources into this repo
- region focus is enabled in the shipped app through `FrameworkProvider`

## 4. Interaction modes

The TUI has three interaction modes:

- `navigation`
- `command`
- `process`

Mode rules:

- `navigation` is the default screen-browsing mode
- `command` is for free-form CLI command entry
- `process` is for interacting with a running CLI command
- command completion should return the app to `navigation`

## 5. Keyboard rules

Global rules currently shipped by the app:

- `Tab` switches focus between content and sidebar
- `:` opens the command line
- `q` quits the app
- `Esc` goes back, or returns to dashboard when there is no back stack
- `Enter` triggers the primary action for the active screen
- when sidebar focus is active, arrows + `Enter` belong to the sidebar
- when content focus is active, arrows + `Enter` belong to the active screen
- hotkeys `d p l t r s w c g m x` jump to major screens

Process-mode rules:

- `Enter` sends a newline to the running process
- command input sends stdin to the active process
- `Esc` stops the process

## 6. Screen rules

The active screen set is:

- Dashboard
- Plan
- Lessons
- Lesson Detail
- Stats
- Review
- Speak
- Write
- Config
- Log
- Mode
- Terminal

Every shipped screen must:

- have a clear single job
- render real data from `AppDataProvider`
- handle empty states without placeholders
- avoid hardcoded fake/demo content unless explicitly marked as test-only fixtures
- avoid calling hooks conditionally
- avoid spawning processes directly inside presentational screen components

## 7. Data rules

Source of truth:

- business behavior lives in `src/commands/` and `src/core/`
- TUI data bootstrap starts in `src/cli.tsx`
- app-wide shared UI data lives in `AppDataProvider`
- embedded command execution is owned by `apps/tui-app/src/commandRunner.ts`

Design implication:

- screens should explain and expose state clearly
- screens should not duplicate planner, scoring, review, or storage logic
- fake client-side copies of backend workflows are not acceptable when the real command already exists

## 8. Visual rules

Use the framework primitives and Ink styling conservatively.

Prefer:

- short headings
- compact panels
- semantic color use
- dim metadata instead of noisy labels
- clear section grouping

Avoid:

- placeholder paragraphs
- repeated boilerplate footers inside screens
- large walls of raw JSON
- multi-panel density that becomes unreadable in a terminal
- decorative color use without meaning

## 9. Terminal and command UX

The embedded command area is a command console, not a fake shell emulator.

Rules:

- use `CommandBar` for command/process input
- use `ProcessOutputPanel` and `TerminalScreen` for command output
- keep prompts explicit, for example `eng>` for commands and `stdin>` for running processes
- prefer launching existing CLI commands over rebuilding the behavior in-screen
- refresh the app snapshot after process exit so the user sees the new persisted state immediately

## 10. Testing and review expectations

Any meaningful TUI design or behavior change should be verified with:

- `npx tsc -p apps/tui-app/tsconfig.json --noEmit`
- `npm test -- apps/tui-app/src/screens apps/tui-app/src`
- `npm test` when shared behavior changes
- manual TTY smoke checks when keyboard or process behavior changes

See `docs/dev/TESTING.md` for the exact workflow.

## 11. Anti-patterns

Do not introduce these again:

- placeholder screens that only look complete
- demo data inside production screens when real data exists
- fake terminal panels with no working input path
- hook-using components invoked as plain functions
- duplicated navigation systems outside the framework shell
- local copies of the framework package
- resurrecting `src/tui/` as a second app implementation
