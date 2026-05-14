# Active TUI Checklist

> Last updated: 2026-05-14
> Backend intelligence layer: complete and frozen by default
> Active frontend package: `apps/tui-app`
> External framework package: `@maivandrahmani/englishos-tui-framework@^0.3.1`

This file is the active engineering checklist for the current repository state. It replaces the old migration-era task list that assumed the framework still lived inside this repo.

## Current baseline

### Done

- [x] Local TUI framework sources removed from this repo
- [x] Old `src/tui/` implementation removed from this repo
- [x] CLI default action renders the new TUI from `apps/tui-app`
- [x] Real app data is loaded into the TUI at startup
- [x] Core screen set is rebuilt in `apps/tui-app/src/screens/`
- [x] Screen registry is active and sidebar-driven
- [x] Framework focus-region model is enabled for content vs sidebar
- [x] Embedded command console runs the real CLI with the active data dir
- [x] Terminal output is shown inside `TerminalScreen`
- [x] Process completion refreshes app data from disk
- [x] Process mode now returns automatically to navigation mode after command exit
- [x] Sidebar arrow navigation + `Enter` opens the selected screen correctly
- [x] `Tab` switches focus between content and sidebar in live TTY use
- [x] Local app-specific `CommandBar` implementation removed in favor of framework `CommandBar`
- [x] TUI launch helpers exist: `npm run app`, `bin/eng-app`, `eng.command`

### Active screen set

- [x] Dashboard
- [x] Plan
- [x] Lessons
- [x] Lesson Detail
- [x] Stats
- [x] Review
- [x] Speak
- [x] Write
- [x] Config
- [x] Log
- [x] Mode
- [x] Terminal

## Active architecture invariants

Keep these true unless intentionally changing the architecture:

- [x] `apps/tui-app` remains the only in-repo TUI application package
- [x] framework code is consumed from npm, not copied locally
- [x] framework imports come only from `@maivandrahmani/englishos-tui-framework`
- [x] `src/core/` and `src/commands/` remain the behavioral source of truth
- [x] embedded commands are executed through `apps/tui-app/src/commandRunner.ts`
- [x] TUI refreshes from persisted JSON after command exit
- [x] command-session hooks run below framework providers
- [x] explicit `ScreenProvider -> FrameworkProvider` layering is preserved until upstream framework behavior changes

## Verification checklist for TUI work

Run these for any meaningful TUI change:

- [ ] `npx tsc -p apps/tui-app/tsconfig.json --noEmit`
- [ ] `npm test -- apps/tui-app/src/screens apps/tui-app/src`
- [ ] `npm test` when shared behavior changed
- [ ] manual TTY smoke when keyboard, focus, navigation, or process behavior changed

Suggested manual TTY smoke flow:

- [ ] launch `node --import tsx src/cli.tsx --data-dir /tmp/english-os-smoke`
- [ ] press `Enter` on onboarding and verify `start` runs
- [ ] verify mode returns to `navigation` after command exit
- [ ] open `:` and run another command such as `stats` or `config`
- [ ] move in the sidebar with arrows and press `Enter`
- [ ] verify the selected screen opens instead of the terminal hijacking the action

## Open backlog

These are the main unfinished areas that still make sense from the current baseline.

### App backlog

- [ ] Add V2-facing feature screens if the product still wants them inside the TUI
- [ ] Tighten `apps/tui-app` typing, especially around `lessons`, `config`, and `aiFeedback`
- [ ] Add more reusable app-level test helpers for screen wrappers and default app data

## Planned screen roadmap

This section is the product-and-engineering contract for the next TUI screens.

Use it when deciding:

- which screens still deserve implementation
- what each screen is responsible for
- which existing CLI/core modules should remain the source of truth
- what counts as "done" vs another placeholder

### Rules for every new screen

Every new screen must:

- have one primary responsibility
- render real data from `src/core/` or from persisted state already loaded by the app
- delegate mutations/heavy logic to existing commands/core modules where possible
- define empty/loading/error states explicitly
- define keyboard behavior explicitly
- avoid duplicating backend workflows already available through CLI commands
- ship with screen tests and at least one manual TTY verification note if interaction is non-trivial

Every new screen must not:

- invent fake/demo-only datasets for production rendering
- dump raw JSON unless that is the intentional diagnostic UI
- become a generic "misc dashboard" for unrelated information
- hide important actions behind undocumented keybindings

### Planned screens by priority

#### 1. Content Packs

- Purpose:
  Show installed content packs, pack metadata, lesson counts, covered levels/tracks, and import/validation status.
- Primary user value:
  Let the learner or maintainer understand what content is available without leaving the TUI.
- Source of truth:
  `eng content list`, `eng content info <pack-id>`, `src/commands/content.ts`, content manifests under installed packs.
- Screen responsibilities:
  - list installed packs
  - show pack summary and manifest metadata
  - show lessons count / track coverage / CEFR coverage
  - expose the next action to validate or import another pack through the command console
- Nice-to-have:
  - indicate which pack owns the currently selected lesson
  - highlight empty/fixture/internal packs clearly
- Must not do:
  - perform custom import logic inside the screen
  - mutate content files directly from the UI
- Done when:
  - learner can see all installed packs and basic coverage
  - empty state is useful when no packs are installed
  - key action paths point to real CLI commands

#### 2. Curriculum

- Purpose:
  Surface the active curriculum blueprint so the user can inspect progression across A2-C2.
- Primary user value:
  Make level progression and expected competencies visible without reading raw blueprint files.
- Source of truth:
  `eng curriculum ...`, `src/commands/curriculum.ts`, `src/core/content/curriculumBlueprint.ts`, validator output.
- Screen responsibilities:
  - show level ladder / transitions
  - summarize target competencies or milestones per level
  - surface curriculum alignment gaps when available
  - show recommended next authoring or coverage actions
- Nice-to-have:
  - drill into a level or transition detail screen later
  - cross-link to Standards / Templates / Author screens
- Must not do:
  - clone curriculum validation logic into the UI
  - pretend coverage is complete when validation reports gaps
- Done when:
  - user can understand the progression structure from one screen
  - gaps or missing coverage are visible, not hidden

#### 3. Concept Graph

- Purpose:
  Present the concept/taxonomy layer behind lessons, skills, and dependencies.
- Primary user value:
  Help advanced users and maintainers understand how concepts connect across content.
- Source of truth:
  concept/taxonomy registries in `src/core/content/`, concept references in content packs, future analytics joins.
- Screen responsibilities:
  - show concept groups or concept nodes in a terminal-friendly structure
  - surface dependencies / prerequisites / related concepts
  - show which lessons or tracks reference the concept
- Nice-to-have:
  - support filtered views by skill or level
  - support drill-down from a lesson into linked concepts
- Must not do:
  - attempt a complex ASCII graph that becomes unreadable
  - visualize relationships with decorative noise instead of usable summaries
- Done when:
  - the concept model is inspectable in a compact, navigable form
  - related lessons/concepts are discoverable from the screen

#### 4. Standards

- Purpose:
  Expose the lesson standards and rule system used to judge lesson quality.
- Primary user value:
  Give authors and maintainers a clear view of what "good lesson structure" means in the system.
- Source of truth:
  `eng standards ...`, `src/commands/standards.ts`, `src/core/content/lessonStandards.ts`.
- Screen responsibilities:
  - list the main lesson rules and thresholds
  - show categories such as explanation quality, examples, checklist completeness, exercise expectations
  - surface validation-oriented summaries in a readable way
- Nice-to-have:
  - compare a selected lesson against standards later
- Must not do:
  - rewrite the standards engine inside the screen
  - replace the CLI validator output with a weaker summary
- Done when:
  - user can review the lesson standards from TUI without losing structure

#### 5. Templates

- Purpose:
  Show built-in exercise templates and explain how they map to exercise types and goals.
- Primary user value:
  Help authors and maintainers understand which exercise shapes already exist before authoring new content.
- Source of truth:
  `eng templates ...`, `src/commands/templates.ts`, `src/core/content/exerciseTemplates.ts`.
- Screen responsibilities:
  - list template types
  - show template purpose, exercise type, and usage notes
  - surface template counts or categories
- Nice-to-have:
  - filter by skill, exercise type, or CEFR target
- Must not do:
  - become a free-form authoring editor in the first version
- Done when:
  - user can inspect available templates and understand where each fits

#### 6. Practice

- Purpose:
  Provide a focused TUI entry point into adaptive practice selection and practice-related next actions.
- Primary user value:
  Let the learner start the right practice flow quickly from inside the TUI.
- Source of truth:
  `eng practice [track]`, planner output, weak-skill detection in stats/progress layers.
- Screen responsibilities:
  - show available practice routes
  - highlight recommended track based on weakest area or plan
  - launch real practice commands through the command console
- Nice-to-have:
  - distinguish guided, weakest-skill, and track-specific practice flows
- Must not do:
  - duplicate the actual practice engine inside the screen
  - claim a session started if only a local UI state changed
- Done when:
  - learner can choose or confirm a practice route and launch the real CLI flow

#### 7. Author

- Purpose:
  Give maintainers/authors a terminal-native view into content authoring guidance and pack diagnostics.
- Primary user value:
  Keep authoring workflows inside the same environment as the rest of the product.
- Source of truth:
  `eng author ...`, `src/commands/author.ts`, `src/core/authoring/`.
- Screen responsibilities:
  - show authoring guidance
  - surface pack heuristics / warnings / missing pieces
  - point to next actions for improving educational quality
- Nice-to-have:
  - connect pack diagnostics with Standards / Templates / Curriculum screens
- Must not do:
  - become a full text editor for lesson JSON in the first version
- Done when:
  - author can inspect guidance and diagnostics from TUI with real data

#### 8. Weak Spots

- Purpose:
  Centralize learner weaknesses across skills, topics, concepts, and mistake patterns.
- Primary user value:
  Turn scattered diagnostics into one clear intervention screen.
- Source of truth:
  current `stats`, `review`, mistake patterns, weak-topic logic, analytics-aware weak spot helpers in `src/core/progress/weakSpots.ts`.
- Screen responsibilities:
  - show ranked weak areas
  - separate skill-level weakness from topic/pattern weakness
  - suggest the next repair action such as review, practice, lesson, or output task
- Nice-to-have:
  - jump directly into the right lesson/review/practice flow
- Must not do:
  - duplicate review queues or stats screen wholesale
  - show generic advice without linking it to actual weak signals
- Done when:
  - learner can answer "what should I fix next?" from one screen

#### 9. Analytics

- Purpose:
  Provide a deeper system-level learning analytics view beyond the current `Stats` screen.
- Primary user value:
  Help advanced users or maintainers inspect retention, concept practice, trend health, and curriculum diagnostics.
- Source of truth:
  analytics pipeline/store/heatmap/trends/diagnostics under `src/core/analytics/`.
- Screen responsibilities:
  - show trend summaries across time
  - show concept or skill health summaries
  - surface retention/at-risk indicators where data exists
  - expose diagnostic summaries without overwhelming the learner
- Nice-to-have:
  - subviews for learner analytics vs maintainer diagnostics
  - drill into concept-level heat or trend details
- Must not do:
  - replace the simpler `Stats` screen for day-to-day use
  - become unreadable through dense tables with no prioritization
- Done when:
  - the screen adds meaningful insight that `Stats` does not already provide

### Suggested implementation order

Build in this order unless product priorities change:

1. Content Packs
2. Weak Spots
3. Practice
4. Analytics
5. Curriculum
6. Standards
7. Templates
8. Author
9. Concept Graph

Rationale:

- Content Packs and Weak Spots are the clearest user-facing wins
- Practice is the fastest route from insight to action
- Analytics/Curriculum/Standards/Templates/Author build out the V2 maintainer surface
- Concept Graph is valuable but easiest to overbuild, so it should come after the simpler utility screens

### Framework follow-up backlog

These are not in-repo framework tasks, but they are relevant when touching the integration:

- [ ] Upstream the current `ScreenProvider` requirement so `FrameworkProvider` can own that layering itself
- [ ] Add stronger framework-level guidance or helpers for embedded process-driven command consoles
- [ ] Revisit whether full-app integration tests can be made reliable in `ink-testing-library`

### Docs backlog

- [ ] Keep `docs/dev/ARCHITECTURE.md` aligned with the active provider stack and command flow
- [ ] Keep `docs/dev/TESTING.md` aligned with the real verification workflow
- [ ] Keep `docs/dev/TUI_FRAMEWORK_NPM.md` aligned with the currently published framework version
- [ ] Keep agent bootstrap docs aligned with the actual repo layout

## Commit policy for this repo

When work spans multiple concerns, prefer multiple commits instead of one large commit:

- architecture migration / code movement
- behavior fixes
- docs sync

This makes it much easier to review, revert, or cherry-pick later.
