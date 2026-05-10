# V3 — TUI Architecture Refactor & UX Rebuild

> **V2**: Backend intelligence layer — COMPLETE ✅ (frozen)
> **V3**: Terminal application experience — ACTIVE FOCUS 🔄

## TL;DR

> **Quick Summary**: Transform the TUI from a "screen-based CLI dashboard system" into a "real terminal application framework" with a proper app shell, navigation stack, design system, focus engine, command palette, and reusable UI primitives. The V2 backend is frozen — this is a frontend-only architecture refactor.
>
> **Deliverables**:
> - Design system (theme tokens, spacing, color semantics, typography)
> - AppShell layout system (Sidebar + Content + StatusBar + TopBar)
> - Navigation framework (screen stack, breadcrumbs, modals)
> - Focus engine (scoped keyboard, tab nav, focus rings)
> - Command palette (fuzzy search, action registry, replacing `:`)
> - UI primitives library (Panel, Card, Section, List, Table, Sidebar, etc.)
> - All existing screens migrated to new architecture
> - 9 new V2.0 feature screens (ContentPacks, Curriculum, ConceptGraph, Standards, Templates, Practice, Author, WeakSpots, Analytics)
> - Legacy code removed (old theme, footer, command bar)
>
> **Estimated Effort**: Very Large (~75-85 tasks across 4 phases)
> **Parallel Execution**: YES — eacj phase per session with parrallel agents inside
> **Critical Path**: Phase 1 (Foundation) → Phase 2 (Interaction) → Phase 3 (Primitives) → Phase 4 (Migration)

---

## Context

### Original Request
Rebuild the V3 TUI from scratch as a real terminal application framework. V2 backend is done and frozen.

### Architectural Vision
Transform from:
```
screen-based CLI dashboard system
  → per-screen hardcoded Box structures
  → raw useState<Screen> navigation
  → hardcoded ":" command bar
  → raw ANSI color strings in theme.ts
  → per-screen `<Text color={theme.secondary}>` footers
```

into:
```
real terminal application framework
  → AppShell with persistent layout regions
  → screen stack + breadcrumb navigation
  → command palette with fuzzy search
  → semantic color tokens via ThemeProvider
  → shared UI primitives (Panel, Card, Section, List, Table)
  → keyboard scopes + focus engine
  → consistent, reusable, composable architecture
```

### Current State (V1/V2 TUI)
- 12 screens with duplicated layout (header + panels + footer pattern)
- Hardcoded footers in every screen
- Raw `theme.secondary`/`theme.success` ANSI string references
- `useState<Screen>` for navigation (no history, no stack)
- `:` command bar with raw CLI input (no discovery, no fuzzy search)
- Per-screen `useWindowSize()` for responsiveness
- Components: SkillBar, AppFrame, CommandBar (3 total)
- Hooks: useAppState (295 lines), useKeyboardNav (164 lines)
- **V2.0 backend ready** but lacks TUI screens: concept registry, curriculum blueprint, taxonomy, mastery tracking, analytics pipeline (heatmap/trends/diagnostics), adaptive planner, authoring tools, exercise templates, lesson standards, content pack management, resource system, AI confidence scoring

---

### Monorepo Architecture (NEW)

V3 is no longer a single application. It is split into two packages within a monorepo:

- **`packages/tui-framework`** — Reusable TUI framework (AppShell, navigation, focus engine, command palette, UI primitives, theme system). Isolated from application logic. it doenst know anything about tui-app
- **`apps/tui-app`** — Main terminal application (Ink runtime, screens). Consumes framework as internal package.

**Dependency Rule:**
- Framework MUST NOT depend on app.
- App MAY depend on framework.
- Never import from `apps/tui-app` inside `packages/tui-framework`.

**Build Assumptions:**
- Framework is buildable independently.
- App consumes framework via workspace alias: `@tui/framework`.

**Responsibility Split:**
- **Phase 1–3** (Foundation, Interaction, UI Primitives) → MUST live inside `packages/tui-framework`
- **Phase 4** (Screen Migration) → MUST live inside `apps/tui-app`

---

## Architecture Principles

| Principle | Description |
|-----------|-------------|
| **Compose, don't copy** | Screens are composed from primitives, not copy-pasted Box patterns |
| **Centralized layout** | AppShell owns all layout; screens only provide content |
| **Stateful navigation** | Screen stack with history, not a single useState |
| **Semantic over raw** | Color/spacing tokens, not raw values |
| **Scope-based input** | Keyboard scopes, not useInput-everywhere |
| **Register, don't hardcode** | Screen registry, action registry, keybinding registry |
| **Abstract patterns** | Extract patterns into primitives (Panel, List, Table, etc.) |
| **Refactor over extend** | Rewrite architecture, don't add features |

---

## Phase Map

| Phase | Name | Priority | Goal |
|-------|------|----------|------|
| 1 | Foundation | **P0** | AppShell, theme engine, screen registry, design tokens |
| 2 | Interaction | **P0** | Navigation stack, focus engine, command palette, modal system |
| 3 | UI Primitives | **P1** | Reusable components (Panel, Card, List, Table, Sidebar, etc.) |
| 4 | Screen Migration | **P2** | Migrate all screens to new system, remove legacy code |

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES (Vitest + ink-testing-library)
- **Automated tests**: TDD for all new primitives, integration tests for navigation/focus
- **Framework**: Vitest + ink-testing-library (existing)

### QA Policy
Every task MUST include agent-executed QA scenarios.
- New primitives: render tests with snapshots
- Navigation: stack push/pop state assertions
- Focus: keyboard event simulation
- Command palette: fuzzy search input → output assertions
- Evidence: `.sisyphus/evidence/task-{N}-{scenario}.txt`

---

## Execution Strategy

```
Phase 1 (Foundation — P0, MUST be first):
├── T1: Design System Tokens (spacing, color semantics, typography)
├── T2: Theme Engine Refactor (ThemeProvider, semantic→ANSI resolution)
├── T3: AppShell Layout System (Sidebar + Content + StatusBar + TopBar)
├── T4: Screen Abstraction + Registry (Screen interface, ScreenProvider)
├── T5: Layout Primitives (Panel, Card, Section, Divider, Spacer)
├── T6: StatusBar Component (replaces per-screen footers)
├── T7: TopBar Component (replaces per-screen headers)
└── T8: Base types + constants package

Phase 2 (Interaction — P0, after Phase 1):
├── T9: Navigation Framework (screen stack, push/pop, history)
├── T10: Breadcrumb Component
├── T11: Focus Engine (FocusScope, focusable, keyboard scope system)
├── T12: Command Palette (fuzzy search, ActionRegistry, UI)
├── T13: Modal System (ModalProvider, modal stack)
├── T14: Keyboard Scope Registry (replaces useInput-everywhere)
└── T15: Screen Transitions (enter/exit animations)

Phase 3 (UI Primitives — P1, after Phase 1):
├── T16: Sidebar Component (navigation panel)
├── T17: List Component (selectable, scrollable)
├── T18: Table Component (structured data grid)
├── T19: Tabs Component
├── T20: Button Component (+ Badge)
├── T21: EmptyState + LoadingState Components
├── T22: Toast System (transient notifications)
├── T23: SearchInput + SelectableList widgets
└── T24: ConfirmDialog Component

Phase 4 (Screen Migration + New V2.0 Screens — P2, after all above):
├── T25: Write V3 Implementation Checklist (docs)
├── T26: DashboardScreen migration
├── T27: PlanScreen migration
├── T28: LessonsScreen migration
├── T29: LessonDetailScreen migration
├── T30: StatsScreen migration
├── T31: ReviewScreen migration
├── T32: SpeakScreen migration
├── T33: WriteScreen migration
├── T34: ConfigScreen migration
├── T35: LogScreen migration
├── T36: TerminalScreen migration
├── T37: ModeScreen migration
├── T38: ContentPacksScreen (new — V2.0 pack management)
├── T39: CurriculumScreen (new — V2.0 curriculum roadmap)
├── T40: ConceptGraphScreen (new — V2.0 concept registry)
├── T41: StandardsScreen (new — V2.0 lesson standards)
├── T42: TemplatesScreen (new — V2.0 exercise templates)
├── T43: PracticeScreen (new — V2.0 practice drills)
├── T44: AuthorScreen (new — V2.0 content authoring)
├── T45: WeakSpotsScreen (new — V2.0 weak spot analysis)
├── T46: AnalyticsScreen (new — V2.0 study analytics)
├── T47: Remove legacy code (old theme, footer, command bar, SkillBar)
└── T48: Visual polish pass + responsiveness audit

Final Verification:
├── F1: Architecture compliance audit
├── F2: Code quality + typecheck + all tests
├── F3: Manual QA (keyboard nav, focus, command palette)
└── F4: Dead code / scope fidelity check
```

---

## Dependencies

```txt
Phase 1 → Phase 2 → Phase 3 → Phase 4
(Parallel within phases)
├── T1+T2 (theme) → T3 (AppShell)
├── T1+T2 (theme) → T5-T7 (primitives that need tokens)
├── T3+T4 (shell+registry) → T9 (navigation)
├── T3+T4 (shell+registry) → T11 (focus)
├── T3+T4 (shell+registry) → T12 (command palette)
├── T9 (nav) → T10 (breadcrumbs)
├── T9+T11 (nav+focus) → T13 (modals)
├── T14 (keyboard scopes) → T15 (transitions)
├── Phase 1 (all) → Phase 3 (primitives reference theme)
├── Phase 1+2+3 → Phase 4 (screens use all systems)
└── Phase 4 → F1-F4
```

---

## TODOs

### Phase 1 — Foundation (P0)

- [x] 1. Design System Tokens

  **What to do**:
  - Create `packages/tui-framework/src/design-system/tokens.ts`
  - **Spacing tokens**: `{ xs: 1, sm: 2, md: 3, lg: 4, xl: 5, xxl: 8 }` — character-based spacing
  - **Color tokens**: semantic map:
    ```ts
    export const semanticColors = {
      text: { primary: 'white', secondary: 'gray', muted: 'dim', inverse: 'black' },
      status: { success: 'green', warning: 'yellow', error: 'red', info: 'blue' },
      focus: { ring: 'cyan', active: 'cyan', selected: 'blue' },
      surface: { base: 'black', elevated: 'gray', overlay: 'black' },
      border: { default: 'gray', focus: 'cyan', error: 'red' },
    }
    ```
  - **Typography tokens**: `{ heading: 'bold', label: 'none', body: 'none', caption: 'dim', code: 'none' }`
  - **Border tokens**: `{ panel: 'round', card: 'round', modal: 'round', table: 'single' }`
  - Tests: token structure validates, all required keys present, no circular references

  **Parallelization**: YES (Phase 1, with T2, T8)
  **Blocked By**: None
  **Blocks**: T2, T3, T5, T6, T7

  **Commit**: YES | Message: `feat(framework): add design system tokens`

- [x] 2. Theme Engine Refactor (ThemeProvider)

  **What to do**:
  - Create `packages/tui-framework/src/design-system/ThemeProvider.tsx`
  - React context that resolves semantic tokens to terminal-safe values
  - Wrap `<TuiApp>` in `<ThemeProvider>`
  - `useTheme()` hook returns resolved theme object
  - Support dark mode (default) and light mode
  - Replace ALL direct `chalk.` / `theme.` usage with `useTheme()`
  - Tests: provider renders children, theme context provides tokens, light/dark switch works

  **Parallelization**: YES (Phase 1, with T1, T8)
  **Blocked By**: T1 (tokens)
  **Blocks**: T3-T7 (all need theme)

  **Commit**: YES | Message: `feat(framework): add ThemeProvider with semantic color resolution`

- [x] 3. AppShell Layout System

  **What to do**:
  - Create `packages/tui-framework/src/components/AppShell.tsx`
  - Regions:
    ```
    ┌─ TopBar ──────────────────────────────────────┐
    │ ┌─ Sidebar ───┐ ┌─ Content ─────────────────┐ │
    │ │             │ │                           │ │
    │ │             │ │                           │ │
    │ │             │ │                           │ │
    │ └─────────────┘ └───────────────────────────┘ │
    ├─ StatusBar ────────────────────────────────────┤
    └────────────────────────────────────────────────┘
    ```
  - `Content` area renders current screen via ScreenProvider
  - `Sidebar` collapsible (toggle, auto-collapse on narrow terminal)
  - `StatusBar` replaces per-screen footers (keyboard hints, mode indicator)
  - `TopBar` replaces per-screen headers (app name, date, screen title)
  - Responsive: `< 80 cols` → sidebar hidden, `< 100 cols` → compressed layout
  - Remove `AppFrame.tsx` (replaced by AppShell)
  - Tests: renders all regions, collapses sidebar on narrow, StatusBar shows hints

  **Parallelization**: NO (depends on T1, T2 for theme, needs layout context)
  **Blocked By**: T1, T2
  **Blocks**: T4, T6, T7 (StatusBar + TopBar need shell context), T9 (navigation)

  **Commit**: YES | Message: `feat(framework): add AppShell with Sidebar, Content, StatusBar, TopBar layout`

- [ ] 4. Screen Abstraction + Registry

  **What to do**:
  - Create `packages/tui-framework/src/screens/Screen.ts` — Screen interface:
    ```ts
    interface ScreenDefinition {
      id: string
      title: string
      shortcut?: string         // keyboard shortcut (k, a, u, etc.)
      component: React.FC
      sidebar?: boolean          // show in sidebar nav
      category?: 'main' | 'learning' | 'system'
    }
    ```
  - Create `packages/tui-framework/src/screens/registry.ts` — ScreenRegistry:
    ```ts
    class ScreenRegistry {
      register(def: ScreenDefinition): void
      get(id: string): ScreenDefinition
      getAll(): ScreenDefinition[]
      getAllByCategory(cat: string): ScreenDefinition[]
    }
    ```
  - Create `packages/tui-framework/src/screens/ScreenProvider.tsx` — React context providing:
    - Screen registry instance
    - `currentScreenId` + `navigate(id)`
    - `screenParams` (optional params passed to screen)
  - Register all 12 existing screens in the registry (at minimum)
  - Replace `useState<Screen>` in App.tsx with ScreenProvider
  - Tests: register + get screen, navigate changes current screen, unknown screen handled gracefully

  **Parallelization**: YES (Phase 1, with T5, T6, T7)
  **Blocked By**: T3 (AppShell context)
  **Blocks**: T9 (navigation framework builds on this)

  **Commit**: YES | Message: `feat(framework): add Screen registry and provider`

- [ ] 5. Layout Primitives (Panel, Card, Section, Divider, Spacer)

  **What to do**:
  - Create `packages/tui-framework/src/components/Panel.tsx` — bordered box with optional title, follows `<Box borderStyle="round" borderColor={...}>` pattern but using tokens
  - Create `packages/tui-framework/src/components/Card.tsx` — contained visual unit, subtle background
  - Create `packages/tui-framework/src/components/Section.tsx` — labeled group with consistent spacing
  - Create `packages/tui-framework/src/components/Divider.tsx` — horizontal line separator
  - Create `packages/tui-framework/src/components/Spacer.tsx` — consistent gap inserter
  - All use design tokens from theme, not raw values
  - Tests: each primitive renders, accepts theme tokens, handles edge props

  **Parallelization**: YES (Phase 1, all 5 can be built in parallel)
  **Blocked By**: T1, T2 (theme tokens)
  **Blocks**: Phase 4 (screen migration uses these)

  **Commit**: YES | Message: `feat(framework): add Panel, Card, Section, Divider, Spacer primitives`

- [ ] 6. StatusBar Component

  **What to do**:
  - Create `packages/tui-framework/src/components/StatusBar.tsx`
  - Replaces all per-screen hardcoded footers
  - Renders in AppShell.StatusBar region
  - Shows: keyboard shortcuts (context-aware), current screen name, mode indicator
  - Context-aware: shortcuts change based on active screen + focus scope
  - Uses theme tokens for colors
  - Compact at narrow widths
  - Tests: renders shortcuts, updates on screen change, narrow terminal truncation

  **Parallelization**: YES (Phase 1)
  **Blocked By**: T1, T2 (theme)
  **Blocks**: Phase 4 (screen migration)

  **Commit**: YES | Message: `feat(framework): add StatusBar component`

- [ ] 7. TopBar Component

  **What to do**:
  - Create `packages/tui-framework/src/components/TopBar.tsx`
  - Replaces all per-screen hardcoded headers ("English OS 2.0" + date)
  - Shows: app name, screen title (from registry), date, optional actions
  - Uses theme tokens
  - Tests: renders correct screen title, shows date, responsive

  **Parallelization**: YES (Phase 1)
  **Blocked By**: T1, T2 (theme), T4 (screen registry)
  **Blocks**: Phase 4 (screen migration)

  **Commit**: YES | Message: `feat(framework): add TopBar component`

- [x] 8. Base Types + Constants Package

  **What to do**:
  - Create `packages/tui-framework/src/types.ts` — shared types:
    - `ScreenId` union type (all screen IDs)
    - `FocusScope` enum
    - `ThemeTokens` interface
    - `KeyboardShortcut` interface
  - Create `packages/tui-framework/src/constants.ts` — shared constants:
    - Key mappings
    - Screen categories
    - Default layout settings
  - This is the foundation for all Phase 2+ code to import from

  **Parallelization**: YES (Phase 1, with T1, T2)
  **Blocked By**: None
  **Blocks**: Everything

  **Commit**: YES | Message: `feat(framework): add shared types and constants` (MANDATORY)

### Phase 2 — Interaction (P0)

- [ ] 9. Navigation Framework (Screen Stack + History)

  **What to do**:
  - Create `packages/tui-framework/src/navigation/NavigationProvider.tsx`
  - Screen stack: `push(screenId, params?)`, `pop()`, `popToRoot()`, `replace(screenId)`
  - History: track previous screens, enable breadcrumb generation
  - `useNavigation()` hook: exposes `{ currentScreen, push, pop, canGoBack, breadcrumbs, params }`
  - Modal stack: separate `pushModal()`, `popModal()`, `modalStack` for overlay screens
  - Replace `TuiApp.tsx` current screen-switching pattern (conditional renders) with NavigationProvider
  - Tests: push adds to stack, pop returns to previous, breadcrumbs correct, modal stack independent

  **Parallelization**: NO (depends on T3, T4 for shell + registry)
  **Blocked By**: T3, T4
  **Blocks**: T10 (breadcrumbs), T13 (modals)

  **Commit**: YES | Message: `feat(framework): add navigation stack with push/pop/history`

- [ ] 10. Breadcrumb Component

  **What to do**:
  - Create `packages/tui-framework/src/components/Breadcrumbs.tsx`
  - Reads navigation history from NavigationProvider
  - Renders: `Dashboard > Lessons > Present Perfect`
  - Clickable/selectable segments for quick nav
  - Uses theme tokens for colors (active in cyan, inactive in gray)
  - Overflow: truncate middle items with "..."
  - Tests: renders breadcrumbs from history, click navigates, overflow truncation

  **Parallelization**: YES (Phase 2, with T11, T12)
  **Blocked By**: T9 (navigation stack)
  **Blocks**: None (visual component)

  **Commit**: YES | Message: `feat(framework): add Breadcrumbs component`

- [ ] 11. Focus Engine (FocusScope + Focusable + Keyboard Scopes)

  **What to do**:
  - Create `packages/tui-framework/src/interaction/FocusScope.tsx` — wraps a group of focusable items
    - Arrow keys navigate between focusable children
    - Tab/Shift+Tab moves between focus scopes
    - Visual focus ring on active element (cyan border/fg)
    - `autoFocus` prop for default focus
  - Create `packages/tui-framework/src/interaction/focusable.ts` — `useFocusable()` hook:
    - Registers element as focusable within nearest FocusScope
    - Returns `{ focused, onKeyDown, ref }`
  - Create `packages/tui-framework/src/interaction/KeyboardScopeProvider.tsx` — scope system:
    - Scopes: `navigation`, `list`, `command`, `modal`, `textinput`
    - Active scope determines which key handlers fire
    - `useInputInScope(handler, scope)` — wraps useInput with scope check
    - Nested scope priority (modal > command > list > navigation)
  - Tests: FocusScope arrow nav, tab between scopes, scope isolation (pressing `k` in modal doesn't navigate)

  **Parallelization**: NO (depends on T3, T4 for shell context)
  **Blocked By**: T3, T4
  **Blocks**: T14 (keyboard registry), T15 (transitions), Phase 4

  **Commit**: YES | Message: `feat(framework): add FocusScope and KeyboardScope system`

- [ ] 12. Command Palette (Fuzzy Search + Action Registry)

  **What to do**:
  - Create `packages/tui-framework/src/commands/ActionRegistry.ts`:
    ```ts
    interface Action {
      id: string
      label: string
      description?: string
      category: string
      handler: () => void
      shortcut?: string
    }
    class ActionRegistry { register(action): void; search(query): Action[]; }
    ```
  - Register all current commands: `start`, `speak`, `write`, `stats`, `review`, `config`, `log`, `lesson <id>`, `content list`, `curriculum show`, `standards list`, `templates list`, all screen navigations
  - Create `packages/tui-framework/src/components/CommandPalette.tsx`:
    - Opens with `:` or Ctrl+P
    - Text input at top
    - Fuzzy-filtered action list below
    - Keyboard: type to filter, arrows to select, Enter to execute, Escape to close
    - Category headers in results
    - Current `CommandBar.tsx` is replaced by this
  - Tests: opens on `:`, fuzzy search finds matches, Enter executes action, Escape closes, no results state

  **Parallelization**: NO (needs keyboard scope)
  **Blocked By**: T11 (FocusScope + keyboard scopes), T8 (types)
  **Blocks**: T14 (keyboard registry integrates with this)

  **Commit**: YES | Message: `feat(framework): add CommandPalette with fuzzy search and ActionRegistry`

- [ ] 13. Modal System

  **What to do**:
  - Create `packages/tui-framework/src/components/ModalProvider.tsx`
  - Modal stack (renders above current screen)
  - Modal backdrop: dimmed overlay
  - Pre-built modal types: `ConfirmModal`, `InfoModal`, `PromptModal`
  - `useModal()` hook: `{ openModal(id, props), closeModal(), isOpen }`
  - Escape to close, Enter to confirm (configurable)
  - Uses theme tokens
  - Tests: modal opens above screen, escape closes, backdrop rendered, stacked modals

  **Parallelization**: YES (Phase 2, with T10, T15)
  **Blocked By**: T9 (navigation), T11 (focus scope)
  **Blocks**: T22 (Toast), T24 (ConfirmDialog)

  **Commit**: YES | Message: `feat(framework): add ModalProvider and modal stack`

- [ ] 14. Keyboard Scope Registry

  **What to do**:
  - Create `packages/tui-framework/src/interaction/keyboardRegistry.ts`:
    ```ts
    interface Keybinding {
      keys: string
      scope: FocusScope
      handler: () => void
      description: string
    }
    class KeyboardRegistry { register(binding): void; getForScope(scope): Keybinding[]; }
    ```
  - Register all current keyboard shortcuts from `useKeyboardNav.ts`:
    - `q` → quit (scope: navigation)
    - `b` → dashboard (scope: navigation)
    - `k` → concepts (scope: navigation)
    - etc.
  - Register all screen-specific shortcuts per scope
  - Replace `useKeyboardNav.ts` with keyboard registry + scope system
  - Tests: scope isolation, shortcut registration, priority (modal scope wins over navigation)

  **Parallelization**: YES (Phase 2)
  **Blocked By**: T11 (FocusScope + keyboard scopes)
  **Blocks**: T15 (transitions), Phase 4 (screen migration)

  **Commit**: YES | Message: `feat(framework): add KeyboardRegistry replacing useKeyboardNav`

- [ ] 15. Screen Transitions

  **What to do**:
  - Create `packages/tui-framework/src/navigation/ScreenTransition.tsx`
  - Animated screen transitions using Ink's `Transform` or custom CSS-free approach
  - Fade or slide transition between screens
  - Duration: fast (Ink renders synchronously, so minimal flash)
  - Modal transition: slide-up effect
  - Configurable per-screen transition type
  - Tests: transition renders, no console errors

  **Parallelization**: YES (Phase 2)
  **Blocked By**: T11 (focus engine), T14 (keyboard registry)
  **Blocks**: Phase 4 (screen migration uses transitions)

  **Commit**: YES | Message: `feat(framework): add screen transitions`

### Phase 3 — UI Primitives (P1)

- [ ] 16. Sidebar Component

  **What to do**:
  - Create `packages/tui-framework/src/components/Sidebar.tsx`
  - Collapsible navigation panel (renders in AppShell.Sidebar region)
  - Sections: Main | Learning | System
  - Active screen highlighted in cyan, keyboard nav (arrows + Enter)
  - Collapse with `[` shortcut, auto-collapse on narrow terminal
  - Tests: renders registered screens, highlights active, collapse toggle, keyboard nav

  **Parallelization**: YES | **Blocked By**: T3, T4, T11 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add Sidebar with screen navigation`

- [ ] 17. List Component (Selectable, Scrollable)

  **What to do**:
  - Create `packages/tui-framework/src/components/List.tsx` — `items`, `onSelect`, `maxVisible`
  - Keyboard: arrows, Enter to select
  - Overflow handled with "+N more"
  - Tests: renders items, keyboard selection, overflow, empty

  **Parallelization**: YES | **Blocked By**: T11 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add List component`

- [ ] 18. Table Component

  **What to do**:
  - Create `packages/tui-framework/src/components/Table.tsx` — `columns`, `rows`, `onSelect?`
  - Header row bold, alternating rows, overflow truncation
  - Tests: columns render, header bold, alternating, empty, selectable

  **Parallelization**: YES | **Blocked By**: T1, T2 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add Table component`

- [ ] 19. Tabs Component

  **What to do**:
  - Create `packages/tui-framework/src/components/Tabs.tsx` — `tabs`, `active`, `onChange`
  - Left/right arrow nav, active in cyan
  - Tests: renders tabs, active highlight, arrow nav

  **Parallelization**: YES | **Blocked By**: T1, T2, T11 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add Tabs component`

- [ ] 20. Button + Badge Components

  **What to do**:
  - `Button`: `label`, `variant`, focus state themed
  - `Badge`: `text`, `variant` (success/warning/error/info)
  - Tests: render variants, focus state, colors

  **Parallelization**: YES | **Blocked By**: T1, T2 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add Button and Badge`

- [ ] 21. EmptyState + LoadingState Components

  **What to do**:
  - `EmptyState`: `title`, `description?`, `action?` — standardized empty view
  - `LoadingState`: `message?`, `spinner?` — loading view with InkSpinner
  - Tests: render correctly, action button works

  **Parallelization**: YES | **Blocked By**: T1, T2 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add EmptyState and LoadingState`

- [ ] 22. Toast System

  **What to do**:
  - `ToastProvider` + `useToast()` hook
  - Auto-dismiss (3s default), stacks multiple toasts
  - Position: bottom-center above StatusBar
  - Tests: toast appears, auto-dismisses, stacks

  **Parallelization**: YES | **Blocked By**: T11, T13 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add Toast notification`

- [ ] 23. SearchInput + SelectableList Widgets

  **What to do**:
  - `SearchInput`: text with clear, placeholder, autoFocus
  - `SelectableList`: List + built-in filtering by label
  - Tests: input works, filtering works, empty filter state

  **Parallelization**: YES | **Blocked By**: T11, T17 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add SearchInput and SelectableList`

- [ ] 24. ConfirmDialog Component

  **What to do**:
  - Modal dialog: `title`, `message`, `confirmLabel`, `variant`, `onConfirm`, `onCancel`
  - Enter=confirm, Escape=cancel
  - Tests: renders, Enter confirms, Escape cancels

  **Parallelization**: YES | **Blocked By**: T13 | **Blocks**: Phase 4

  **Commit**: YES | Message: `feat(framework): add ConfirmDialog`

### Phase 4 — Screen Migration (P2)

- [ ] 25. Write V3 Implementation Checklist to docs/development_docs/

  **What to do**:
  - Create `docs/development_docs/V3_IMPLEMENTATION_CHECKLIST.md`
  - Content: extracted from this plan — phases, tasks, dependencies, priorities
  - Update `docs/development_docs/AGENT_START_PROMPT.md` with V3 context

  **Parallelization**: YES (any time) | **Blocked By**: None | **Blocks**: None

  **Commit**: YES | Message: `docs: add V3 implementation checklist and update AGENT_START_PROMPT`

- [ ] 26. DashboardScreen Migration

  **What to do**:
  - Use: Screen registry, TopBar, StatusBar, Panel components
  - Remove: hardcoded Box header, hardcoded footer
  - Tests: renders within AppShell, Panel primitives, empty state

  **Blocked By**: T3, T5, T6, T7

  **Commit**: YES | Message: `refactor(app): migrate DashboardScreen`

- [ ] 27. PlanScreen Migration

  **What to do**:
  - Use: Panel, Section, List for task list
  - Remove: hardcoded Box layout, footer
  - Tests: renders tasks as List, empty state

  **Blocked By**: Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): migrate PlanScreen`

- [ ] 28. LessonsScreen Migration

  **What to do**:
  - Use: List for lesson items (selectable), Panel
  - Remove: 1-9 press handler, hardcoded layout
  - Tests: renders lessons as List, selection, empty

  **Blocked By**: T17 (List)

  **Commit**: YES | Message: `refactor(app): migrate LessonsScreen`

- [ ] 29. LessonDetailScreen Migration

  **What to do**:
  - Use: Panel, Section, List for content+checklist
  - Tests: renders lesson, checklist interaction

  **Blocked By**: Phase 1 + Phase 3 primitives

  **Commit**: YES | Message: `refactor(app): migrate LessonDetailScreen`

- [ ] 30. StatsScreen Migration

  **What to do**:
  - Use: Table for weekly stats, List for weak topics, Badge for scores
  - Tests: Table renders, List renders, empty state

  **Blocked By**: T17 (List), T18 (Table)

  **Commit**: YES | Message: `refactor(app): migrate StatsScreen`

- [ ] 31. ReviewScreen Migration

  **What to do**:
  - Use: List for due mistakes, Panel+Section for summary, Badge for severity
  - Tests: List renders, summary panel, empty state

  **Blocked By**: T17 (List)

  **Commit**: YES | Message: `refactor(app): migrate ReviewScreen`

- [ ] 32. SpeakScreen Migration

  **What to do**:
  - Use: Card for feedback, Panel for info, List for corrections
  - Tests: feedback cards, empty state, correction list

  **Blocked By**: T5 (Card), T17 (List)

  **Commit**: YES | Message: `refactor(app): migrate SpeakScreen`

- [ ] 33. WriteScreen Migration

  **What to do**: Same pattern as SpeakScreen

  **Blocked By**: T5, T17

  **Commit**: YES | Message: `refactor(app): migrate WriteScreen`

- [ ] 34. ConfigScreen Migration

  **What to do**:
  - Use: List for config options, Panel for sections, EmptyState for errors
  - Tests: config List, error empty state

  **Blocked By**: T17

  **Commit**: YES | Message: `refactor(app): migrate ConfigScreen`

- [ ] 35. LogScreen Migration

  **What to do**:
  - Use: Table for session log, Panel, EmptyState
  - Tests: Table renders, empty state

  **Blocked By**: T18 (Table)

  **Commit**: YES | Message: `refactor(app): migrate LogScreen`

- [ ] 36. TerminalScreen Migration

  **What to do**:
  - Use: Panel for output, StatusBar for command status
  - Tests: output renders, empty state

  **Blocked By**: Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): migrate TerminalScreen`

- [ ] 37. ModeScreen Migration

  **What to do**:
  - Use: Panel+Section (or flag for deletion if unused)
  - Tests: renders with Panel

  **Blocked By**: Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): migrate ModeScreen`

### New V2.0 Feature Screens — T38–T46

- [ ] 38. ContentPacksScreen — Browse & Manage Content Packs

  **What to do**:
  - New screen connecting to `src/core/content/packRegistry.ts`, `src/core/content/packs.ts`
  - List installed packs with version, CEFR levels, lesson count
  - Show pack details on selection (tracks, topics, lesson IDs)
  - Import/validate flow from TUI (trigger `content validate` / `content import`)
  - Uses: List, Panel, StatusBar, focus scope
  - Tests: lists packs, shows details, empty state (no packs)

  **Blocked By**: T17 (List), Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): add ContentPacksScreen for V2.0 pack management`

- [ ] 39. CurriculumScreen — View Curriculum Roadmap

  **What to do**:
  - New screen connecting to `src/core/content/curriculumBlueprint.ts`, `src/core/content/curriculumValidator.ts`
  - Display curriculum tree: levels → modules → lessons → concepts
  - Show alignment status per lesson (validated/incomplete/missing)
  - Interactive navigation: drill into level → module → lesson
  - Uses: Panel, List (nested/expandable), Section, Tabs, StatusBar
  - Tests: renders curriculum tree, drill-down navigation, alignment status

  **Blocked By**: T17 (List), T19 (Tabs), Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): add CurriculumScreen for V2.0 curriculum blueprint`

- [ ] 40. ConceptGraphScreen — Concept Registry & Taxonomy

  **What to do**:
  - New screen connecting to `src/core/content/conceptRegistry.ts`, `src/core/content/taxonomyRegistry.ts`, `src/core/content/conceptIndexer.ts`
  - View all registered concepts with their taxonomy categories
  - Show concept dependencies/prerequisites (from conceptIndexer)
  - Filter by CEFR level, track, or taxonomy
  - Search/filter concepts by name
  - Uses: List, SearchInput, Panel, Tabs, StatusBar
  - Tests: lists concepts, filters by level, dependency display, search

  **Blocked By**: T17 (List), T23 (SearchInput), Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): add ConceptGraphScreen for V2.0 concept registry`

- [ ] 41. StandardsScreen — Lesson Standards Viewer

  **What to do**:
  - New screen connecting to `src/core/content/lessonStandards.ts`
  - List all standards organized by CEFR level and track
  - Show standard details: ID, description, criteria, example exercises
  - Filter/search standards
  - Uses: Panel, List, Section, SearchInput
  - Tests: lists standards, filters by level, displays details

  **Blocked By**: T17 (List), T23 (SearchInput), Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): add StandardsScreen for V2.0 lesson standards`

- [ ] 42. TemplatesScreen — Exercise Templates Browser

  **What to do**:
  - New screen connecting to `src/core/content/exerciseTemplates.ts`
  - List all exercise templates with metadata (type, difficulty, skill focus)
  - Show template structure: prompt format, expected output, scoring criteria
  - Filter by track and difficulty
  - Uses: Panel, List, Section, Table
  - Tests: renders templates, filter works, detail view

  **Blocked By**: T17 (List), T18 (Table), Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): add TemplatesScreen for V2.0 exercise templates`

- [ ] 43. PracticeScreen — Practice Drills Dashboard

  **What to do**:
  - New screen connecting to `src/core/planner/adaptivePlanner.ts`, `src/core/content/exerciseTemplates.ts`
  - Generate and display practice drills for selected track/difficulty
  - Interactive drill completion within screen
  - Score tracking per session
  - Uses: Card, Panel, List, Button, StatusBar, focus scope
  - Tests: generates drills, track selection, completion flow, score display

  **Blocked By**: T5 (Card), T17 (List), T20 (Button), Phase 1+2

  **Commit**: YES | Message: `refactor(app): add PracticeScreen for V2.0 practice drills`

- [ ] 44. AuthorScreen — Content Authoring Tools

  **What to do**:
  - New screen connecting to `src/core/authoring/` modules (lessonGenerator, publisher, qualityValidator, etc.)
  - Provide TUI-based content authoring workflow:
    - Create/edit lessons, exercises, standards
    - Validate content quality
    - Preview lesson structure
  - Uses: Panel, Card, List, Section, Table, SearchInput, Button, Toast, ConfirmDialog, focus scope
  - Tests: authoring flow, validation, publish preview

  **Blocked By**: T5, T17, T18, T20, T22, T23, T24, Phase 1+2

  **Commit**: YES | Message: `refactor(app): add AuthorScreen for V2.0 content authoring`

- [ ] 45. WeakSpotsScreen — Weak Spots Analysis

  **What to do**:
  - New screen connecting to `src/core/progress/weakSpots.ts`, `src/core/progress/mistakes.ts`
  - Visualize weak topics across all tracks with severity indicators
  - Show recommended next actions per weak spot
  - Drill-down into specific mistakes contributing to each weak spot
  - Uses: Panel, List, Badge, Section, Table
  - Tests: renders weak spots, severity indicators, drill-down to mistakes

  **Blocked By**: T17 (List), T18 (Table), T20 (Badge), Phase 1 primitives

  **Commit**: YES | Message: `refactor(app): add WeakSpotsScreen for V2.0 weak spot analysis`

- [ ] 46. AnalyticsScreen — Study Analytics & Heatmap

  **What to do**:
  - New screen connecting to `src/core/analytics/` (analyticsStore, heatmap, trends, diagnostics)
  - Study heatmap (daily activity over past year)
  - Progress trends over time (per-track charts)
  - Diagnostics view: system health, data integrity
  - Uses: Panel, Table, List, Section, Badge, StatusBar
  - Tests: heatmap renders, trends display, diagnostics info

  **Blocked By**: T17 (List), T18 (Table), T20 (Badge), Phase 1+2

  **Commit**: YES | Message: `refactor(app): add AnalyticsScreen for V2.0 study analytics`

### Cleanup

- [ ] 47. Remove Legacy Code

  **What to do**:
  - Delete legacy files from old `src/tui/` structure: `AppFrame.tsx`, `CommandBar.tsx`, `SkillBar.tsx`, `useKeyboardNav.ts`, `theme.ts`
  - Update: `useAppState.ts` (remove Screen type), `App.tsx` (use AppShell + NavigationProvider)
  - Verify: no remaining imports from deleted files, build passes

  **Blocked By**: ALL migration tasks (T26-T46)

  **Commit**: YES | Message: `refactor(app): remove legacy TUI code`

- [ ] 48. Visual Polish Pass

  **What to do**:
  - Audit all 12 migrated screens + 9 new V2.0 screens: spacing, borders, colors, focus, responsive
  - Check: 80 and 120 column layouts, no overflow, StatusBar correct
  - Snapshot tests at 80 and 120 cols

  **Blocked By**: T26-T46 (all migrations)

  **Commit**: YES | Message: `refactor(app): visual polish and responsiveness audit`

---

## Final Verification Wave (MANDATORY)

- [ ] F1. **Architecture Compliance Audit** — `oracle`
  Verify: AppShell pattern followed (no hardcoded layout in screens), theme uses tokens not raw colors, navigation uses stack (not useState<Screen>), screens use primitives not raw Box structures, keyboard uses scopes not useInput-everywhere.
  Output: `Principles [N/N] | Screens [N/N compliant] | VERDICT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `tsc --noEmit` + linter + `vitest run`. Check for `as any`, `@ts-ignore`, unused imports, dead code, legacy imports from old system.
  Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/N fail] | Legacy Code [N files remaining] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high`
  Execute all QA scenarios end-to-end. Test keyboard navigation (tab, arrows, Enter, Escape). Test command palette fuzzy search. Test screen stack (back navigation). Test modal open/close. Test responsive layout (80 col, 120 col).
  Output: `Scenarios [N/N pass] | Integration [N/N] | VERDICT`

- [ ] F4. **Dead Code / Scope Fidelity Check** — `deep`
  Verify: no V2 backend features were added (frozen), no CLI features were added, no data model changes, no content system changes. Check git diff for scope violations.
  Output: `Scope [CLEAN/N violations] | Legacy Code [CLEAN/N remnants] | VERDICT`

---

## Success Criteria

### Verification Commands
```bash
npm run typecheck  # exit 0
npm run lint       # exit 0
npm test           # all pass
npm run dev        # TUI opens with new AppShell layout
```

### Final Checklist
- [ ] AppShell renders unified layout (sidebar/content/statusbar)
- [ ] All screens use Screen abstraction (registered, not hardcoded)
- [ ] Navigation is stack-based with history
- [ ] Theme uses semantic tokens (no raw ANSI strings)
- [ ] Command palette opens with fuzzy search
- [ ] Focus system works (tab nav, arrow keys, focus rings)
- [ ] Keyboard scopes prevent collisions
- [ ] All 12 V1 screens migrated to new architecture
- [ ] 9 new V2.0 feature screens built (ContentPacks, Curriculum, ConceptGraph, Standards, Templates, Practice, Author, WeakSpots, Analytics)
- [ ] No legacy theme.ts, CommandBar, ScreenFooter, SkillBar remains
- [ ] Layout primitives used instead of per-screen Box structures
- [ ] Responsive layout works at 80 and 120 columns
- [ ] All tests pass
- [ ] Zero V2 backend features were modified
