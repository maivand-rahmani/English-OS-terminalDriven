# TUI Beta Checklist

> Last updated: 2026-05-17
> frontend package: `apps/tui-app`
> framework package: `runeframe@0.4.6`

This checklist is only for the TUI beta.

## Baseline already true

- [x] TUI app lives in `apps/tui-app`
- [x] framework is consumed from npm
- [x] CLI default launch renders the TUI
- [x] app loads real data at startup
- [x] command console runs the real CLI
- [x] terminal output is visible in-app
- [x] app refreshes from persisted data after command exit
- [x] focus can move between content and sidebar

## Keep true

- [x] `src/core/` and `src/commands/` stay the behavioral source of truth
- [x] framework imports come only from `runeframe`
- [x] command-session hooks stay below framework providers
- [x] TUI remains a documented beta/reference frontend

## Optional beta work

- [ ] tighten app typing where context data is still loose
- [ ] add small regression-focused test helpers
- [ ] improve narrow-terminal readability where needed
- [ ] document migration lessons useful for the future web app

## Verification for meaningful TUI changes

- [ ] `npx tsc -p apps/tui-app/tsconfig.json --noEmit`
- [ ] `npm test -- apps/tui-app/src/screens apps/tui-app/src`
- [ ] `npm test` when shared behavior changed
- [ ] manual TTY smoke when keyboard or process behavior changed
