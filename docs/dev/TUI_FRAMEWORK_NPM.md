# TUI Framework via npm

> Last updated: 2026-05-14

English OS now consumes its TUI framework exclusively from npm.

## Package

- package: `@maivandrahmani/englishos-tui-framework`
- active app dependency: `^0.3.1`
- active consumer: `apps/tui-app/`

The old local workspace package `packages/tui-framework/` has been removed from this repo.

## Install / update

Install project dependencies normally:

```bash
npm install
```

Update the framework package explicitly:

```bash
npm install @maivandrahmani/englishos-tui-framework@latest -w apps/tui-app
```

## Public imports only

Import framework APIs from the package root only:

```ts
import {
  FrameworkProvider,
  ScreenProvider,
  AppShell,
  Sidebar,
  StatusBar,
  TopBar,
  ScreenRenderer,
  useCommandSession,
  CommandBar,
  ProcessOutputPanel,
} from '@maivandrahmani/englishos-tui-framework'
```

Do not import from `dist/*` or any internal package paths.

## Current app wiring

The active TUI uses this shape:

```text
ScreenProvider
  -> FrameworkProvider
    -> AppDataProvider
      -> AppShellWithNav
      -> CommandBar
```

Important detail: the app currently mounts an explicit `ScreenProvider` above `FrameworkProvider` because the published framework still assumes screen context exists before navigation hooks run.

## Active framework features used by the app

English OS currently uses the framework for:

- app shell layout
- screen registry + rendering
- sidebar navigation with focus regions
- status bar and top bar
- scoped keyboard input
- region-gated keyboard input for content vs sidebar
- command-session state machine
- process output rendering
- shared primitives such as `Panel`, `Badge`, and `EmptyState`

The embedded command console specifically depends on:

- `useCommandSession`
- `CommandBar`
- `ProcessOutputPanel`
- `ProcessRunner` / `RunningProcess`

## App-owned responsibilities

The framework is generic. English OS still owns:

- the app screen registry
- `AppDataProvider`
- command routing decisions like `Enter -> start` or `Enter -> review --interactive`
- the process runner implementation that points at this repo's CLI
- disk refresh after a command exits

The framework now owns the sidebar interaction model again:

- `Tab` switches between `content` and `sidebar`
- the built-in `Sidebar` is the actionable sidebar component
- content screens use framework region-gated input hooks so arrow keys and `Enter` stay in the active region

## Rules for future changes

- do not reintroduce framework source files into this repo
- do not import framework internals
- prefer upgrading the npm package rather than copying framework code locally
- if a framework bug is found, fix it upstream and then update the dependency here
