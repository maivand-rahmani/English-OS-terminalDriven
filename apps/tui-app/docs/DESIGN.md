# TUI Design

> Last updated: 2026-05-17

This document describes the active design and interaction rules for the TUI beta.

## Product shape

The TUI is a terminal-native shell around the real CLI.

That means:

- screens render real persisted data
- commands run through the actual CLI
- process output is visible inside the app
- command completion refreshes state from disk

## Layout

Current shell shape:

```text
TopBar
Sidebar | Screen content
StatusBar
CommandBar
```

Rules:

- keep the shell compact
- prefer one primary content column
- avoid decorative ASCII and oversized headers
- keep status and shortcut hints in shared shell chrome

## Interaction modes

The TUI has three modes:

- `navigation`
- `command`
- `process`

Command completion should return to `navigation`.

## Keyboard rules

Global behavior:

- `Tab` switches focus between content and sidebar
- `:` opens the command line
- `q` quits
- `Esc` goes back or returns to dashboard
- `Enter` triggers the active action
- hotkeys `d p l t r s w c g m x` jump to major screens

Region behavior:

- when sidebar focus is active, arrows and `Enter` belong to the sidebar
- when content focus is active, arrows and `Enter` belong to the screen

## Screen rules

Each screen should:

- have one clear job
- render real data from `AppDataProvider`
- define empty states clearly
- avoid fake production content
- avoid duplicating backend workflows

## Visual rules

Prefer:

- short headings
- compact panels
- meaningful color
- dim metadata
- clear grouping

Avoid:

- giant placeholder text
- raw JSON walls
- decorative colors without meaning
- density that breaks at normal terminal widths

## Review standard

Treat TUI work as beta stabilization and documentation work unless there is a strong reason to expand it further.
