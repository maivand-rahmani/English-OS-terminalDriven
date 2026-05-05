# Development Plan

## Goal

Build English OS 2.0 as a polished terminal-native English learning system. Version 1.0 must be the complete product engine: terminal UI, learner data, progress, scoring, AI feedback, content-pack support, review loops, and command workflows.

Version 1.0 is not a lesson-volume release. It is the full operating system for learning. Version 2.0 is where the lesson library, external resources, guided resource paths, and large CEFR curriculum packs become the main focus.

The implementation should deliver a complete learning loop:

1. The learner opens `eng`.
2. The app shows current status and today’s plan.
3. The learner studies a lesson.
4. The learner practices.
5. The learner speaks or writes.
6. The app logs the session.
7. The app updates progress.
8. The app recommends the next action.

## Release Strategy

### V1.0: Full System Engine

V1.0 builds the whole English OS platform:

- Complete terminal app shell.
- Direct command system.
- Local learner database.
- CEFR and five-skill progress model.
- Topic/checklist engine.
- Practice engine.
- Speaking and writing output flows.
- AI feedback integration.
- Mistake tracking.
- Daily and weekly planning.
- Content-pack architecture.
- Content validation and import tools.
- Documentation for adding lessons after v1.0.

V1.0 may include small internal fixtures for automated tests, but it must not be framed as a curriculum product.

### V2.0: Curriculum, Lessons, And Resources

V2.0 focuses on educational content depth:

- Full A2-C2 lesson packs.
- Resource library for grammar, vocabulary, listening, speaking, and writing.
- Links to external videos, podcasts, articles, docs, and exercises.
- Resource scheduling.
- Lesson authoring workflow.
- Content quality checks.
- CEFR coverage dashboards.
- Themed learning paths such as developer English, interviews, travel, daily life, and academic English.
- Optional downloadable/importable community packs.

## Product Scope For V1.0

### In Scope

- Node.js + TypeScript CLI.
- Full-screen terminal UI with Ink.
- Direct commands with Commander.
- Local JSON persistence.
- CEFR levels A2, B1, B2, C1, C2.
- Five skill tracks: grammar, vocabulary, listening, speaking, writing.
- Content-pack schema, registry, validation, import, and listing.
- Topic checklists.
- Daily plan generation.
- Speaking transcript mode.
- Writing feedback mode.
- AI feedback through `@ai-sdk/openai-compatible`.
- Progress and stats.
- Mistake tracking.
- Weekly review basics.
- Unit tests and CLI smoke tests.

### Out Of Scope For V1.0

- Browser UI.
- Mobile app.
- Real microphone recording.
- Speech-to-text.
- Audio streaming.
- User accounts.
- Cloud sync.
- Payment system.
- Full A2-C2 textbook-scale lesson library. This is V2.0 scope.
- Large curated resource database. This is V2.0 scope.

## Technical Stack

### Language And Runtime

- Node.js.
- TypeScript.
- ESM modules.
- `tsx` for local development.

### CLI And TUI

- `commander` for command definitions.
- `ink` and `react` for full-screen terminal UI.
- `chalk` for styled non-interactive output.
- `ora` for non-TUI loading states.

### AI

- `ai`
- `@ai-sdk/openai-compatible`

Provider defaults:

```text
Base URL: https://opencode.ai/zen/go/v1
Model: deepseek-v4-flash
API key env: ENGLISH_OS_API_KEY
```

The user-provided endpoint includes `/chat/completions`. The AI SDK provider should receive the base URL only.

### Data

- Local JSON files in `~/.english-os/`.
- Zod validation for all loaded data.
- Atomic write pattern for persistence.

### Testing

- `vitest`.
- `ink-testing-library`.
- `execa`.
- `mock-stdin`.

## Architecture

### Layers

#### CLI Layer

Responsible for:

- Parsing commands.
- Routing to direct output or TUI screens.
- Setting process exit codes.
- Handling command help.

No business logic should live here.

#### TUI Layer

Responsible for:

- Dashboard.
- Navigation.
- Lesson display.
- Interactive forms.
- Timers.
- Visual feedback.

TUI components should receive prepared view models where possible.

#### Core Layer

Responsible for:

- Curriculum lookup.
- Progress calculation.
- Scoring.
- Review scheduling.
- Mistake normalization.
- Daily plan generation.
- AI request orchestration.

Core functions should be testable without rendering terminal UI.

#### Storage Layer

Responsible for:

- Locating the data directory.
- Creating default files.
- Reading JSON.
- Validating JSON.
- Writing JSON.
- Backing up corrupted files.

The rest of the app should not call `fs` directly.

#### Content Layer

Responsible for:

- Lessons.
- Exercises.
- Prompts.
- CEFR maps.
- Skill requirements.

Content should be structured data, not hardcoded inside command handlers.

V1.0 must treat lessons as installable content packs. A future lesson pack should be addable without changing command handlers, scoring logic, or TUI screens.

## Recommended File Structure

```text
src/
  cli.tsx
  commands/
    index.ts
    start.ts
    lesson.ts
    practice.ts
    speak.ts
    write.ts
    log.ts
    stats.ts
    review.ts
    config.ts
    content.ts
  tui/
    App.tsx
    theme.ts
    components/
      AppFrame.tsx
      SkillBar.tsx
      StatusPanel.tsx
      CommandHint.tsx
      LessonCard.tsx
      Checklist.tsx
      Timer.tsx
    screens/
      DashboardScreen.tsx
      LessonScreen.tsx
      PracticeScreen.tsx
      SpeakScreen.tsx
      WriteScreen.tsx
      StatsScreen.tsx
      ReviewScreen.tsx
      ConfigScreen.tsx
  core/
    ai/
      provider.ts
      prompts.ts
      feedback.ts
      schemas.ts
    content/
      curriculum.ts
      packs.ts
      selectors.ts
      schemas.ts
      validate.ts
    planning/
      dailyPlan.ts
      weakSpots.ts
    progress/
      completion.ts
      scoring.ts
      levels.ts
    review/
      schedule.ts
      mistakes.ts
    storage/
      paths.ts
      jsonStore.ts
      defaults.ts
      migrations.ts
    time/
      dates.ts
  content/
    lessons/
    prompts/
  tests/
```

## Data Files

Store runtime data in:

```text
~/.english-os/
```

Initial files:

```text
profile.json
progress.json
sessions.json
mistakes.json
reviews.json
ai-feedback.json
config.json
```

### Config Defaults

```json
{
  "dailyGoalMinutes": 120,
  "uiLanguage": "en-ru-hints",
  "ai": {
    "enabled": true,
    "baseUrl": "https://opencode.ai/zen/go/v1",
    "model": "deepseek-v4-flash"
  },
  "dataDir": "~/.english-os"
}
```

### Initial Skill Scores

Use conservative defaults:

```json
{
  "grammar": 10,
  "vocabulary": 10,
  "listening": 5,
  "speaking": 5,
  "writing": 5
}
```

Do not pretend the learner is advanced before evidence exists.

## Milestone 1: Project Scaffold

### Deliverables

- `package.json`.
- `tsconfig.json`.
- Source folder.
- CLI entrypoint.
- Basic `eng --help`.
- Basic test setup.
- Lint and format scripts.

### Commands

Expected package scripts:

```json
{
  "dev": "tsx src/cli.tsx",
  "build": "tsc",
  "test": "vitest run",
  "test:watch": "vitest",
  "lint": "eslint .",
  "format": "prettier --write .",
  "typecheck": "tsc --noEmit"
}
```

### Acceptance Criteria

- `npm run typecheck` passes.
- `npm test` runs.
- `npm run dev -- --help` shows commands.
- No user data is written into the repository.

## Milestone 2: Storage And Schemas

### Deliverables

- Data directory resolver.
- JSON read/write helpers.
- Zod schemas.
- Default data creation.
- Corruption backup behavior.
- Tests for all storage flows.

### Acceptance Criteria

- First run creates valid data files.
- Missing files are recreated.
- Invalid JSON is backed up before repair.
- Storage functions are covered by tests.

## Milestone 3: Content-Pack And Curriculum System

### Deliverables

- CEFR level model.
- Skill track model.
- Lesson schema.
- Exercise schema.
- Content pack schema.
- Content pack manifest.
- Content pack loader.
- Content pack validator.
- Content pack import command.
- Content pack listing command.
- Lesson lookup by ID and aliases.
- Empty-library states for users with no installed packs.
- Internal test fixtures for lesson/practice flow tests.

### Acceptance Criteria

- Invalid lesson content fails validation.
- A valid external content pack can be imported without code changes.
- `eng content list` shows installed packs and lesson counts.
- `eng content validate <path>` validates a pack and reports actionable errors.
- `eng lesson <id>` can load any lesson from an installed pack.
- If no lesson pack is installed, the app shows a clear next step instead of failing.
- Test fixtures include at least one grammar lesson and one output task, but they are not marketed as the product curriculum.

## Milestone 4: Core Progress And Scoring

### Deliverables

- Checklist completion.
- Exercise attempt recording.
- Score events.
- Skill score calculation.
- Topic completion rules.
- Weak spot detection.

### Scoring Rules

- Completion events add small positive deltas.
- Repeated mistakes reduce confidence but should not punish too aggressively.
- Speaking and writing output should matter more than passive study.
- Score history must explain why a score changed.

### Acceptance Criteria

- Completing a checklist updates topic state.
- Practice accuracy affects score.
- Output completion is visible in daily stats.
- Weakest skill is deterministic.

## Milestone 5: Daily Plan

### Deliverables

- Daily plan generator.
- Plan persistence.
- Review due item selector.
- Output requirement.

### Plan Rules

Every daily plan must include:

- One main lesson or review.
- One practice task.
- One vocabulary action.
- One speaking or writing output task.
- Estimated minutes.

Prefer weak skills and due reviews.

### Acceptance Criteria

- `eng start` shows a plan.
- Generated plan changes based on weak spots.
- Plan never omits output.
- Plan can be displayed offline.

## Milestone 6: TUI Dashboard

### Deliverables

- Full-screen `eng` app.
- Dashboard layout.
- Skill bars.
- Today’s plan panel.
- Weak spots panel.
- Navigation hints.

### Acceptance Criteria

- Dashboard renders in wide terminals.
- Dashboard remains readable in narrow terminals.
- No important text overlaps.
- User can exit with `q` or Ctrl+C.

## Milestone 7: Direct Commands

### Deliverables

- `eng start`.
- `eng lesson <topic>`.
- `eng practice [track]`.
- `eng log`.
- `eng stats`.
- `eng review`.
- `eng config`.
- `eng content list`.
- `eng content validate <path>`.
- `eng content import <path>`.

### Acceptance Criteria

- Each command works without opening the full TUI.
- Each command has useful `--help`.
- Commands return non-zero exit code for invalid input.
- Non-interactive output is readable and styled.
- Content commands can add lessons after v1.0 without code changes.

## Milestone 8: Speaking Transcript Mode

### Deliverables

- `eng speak`.
- Prompt selection.
- Timer.
- Transcript input.
- Local save.
- AI feedback when configured.
- Offline fallback.

### Acceptance Criteria

- Speaking mode can complete without AI.
- Transcript is saved.
- AI feedback is parsed and stored when API key exists.
- Mistakes extracted from AI feedback become review items.

## Milestone 9: Writing Mode

### Deliverables

- `eng write`.
- Prompt selection.
- Multi-line input.
- AI correction.
- Mistake extraction.
- Progress update.

### Acceptance Criteria

- Writing mode can complete without AI.
- Writing output is counted in stats.
- AI correction is shown in learner-friendly form.
- Mistakes are saved with pattern tags.

## Milestone 10: Weekly Review

### Deliverables

- Due mistake review.
- Due topic review.
- Weekly summary.
- Next-week recommendations.

### Acceptance Criteria

- `eng review` shows due mistakes.
- Resolved mistakes can be marked.
- Weekly summary includes output days, minutes, and weak skills.
- Recommendations point to real available lessons or drills.

## AI Integration Plan

### Provider

Create one provider module. Do not spread provider setup across commands.

Responsibilities:

- Read environment variables.
- Return null when no key exists.
- Create model instance.
- Wrap common errors.

### Prompt Design

Use separate prompts for:

- Speaking feedback.
- Writing feedback.
- Grammar explanation.
- Weekly review.

Internal prompts should ask for JSON. The UI should render friendly text from validated JSON.

### Failure Handling

When AI fails:

- Keep the learner’s submitted work.
- Show a short error.
- Tell them the session was still logged.
- Do not lose progress.

## Test Strategy

### Unit Tests

Cover:

- Storage.
- Schema validation.
- Daily plan generation.
- Scoring.
- Topic completion.
- Review scheduling.
- Mistake extraction normalization.

### Component Tests

Cover:

- Dashboard render.
- Skill bars.
- Checklist render.
- Lesson screen.
- Stats screen.

### CLI Smoke Tests

Cover:

- `eng --help`.
- `eng start`.
- `eng lesson <fixture-lesson-id>`.
- `eng stats`.
- Invalid topic handling.

### AI Tests

Use mocked model calls. Do not require network access in tests.

Cover:

- Valid AI JSON parsing.
- Invalid AI JSON fallback.
- API error handling.
- Missing API key.

## Implementation Order

1. Scaffold project.
2. Add storage schemas.
3. Add content-pack schemas, validation, and import.
4. Add core progress and scoring.
5. Add direct commands.
6. Add TUI dashboard.
7. Add speaking mode.
8. Add writing mode.
9. Add review mode.
10. Polish styling and tests.

This order keeps the learning engine real before the interface gets fancy.

## Definition Of Done For V1.0

V1.0 is done when a learner can use the complete system engine:

```text
eng
eng start
eng content list
eng content validate ./some-pack
eng content import ./some-pack
eng lesson <lesson-id-from-installed-pack>
eng practice grammar
eng speak
eng write
eng log
eng stats
```

And the app:

- Stores progress locally.
- Shows weak spots.
- Requires daily output.
- Gives AI feedback when configured.
- Works without AI.
- Imports and validates lesson packs.
- Handles empty content libraries gracefully.
- Passes tests.

## V2.0 Plan: Lessons And Resource Expansion

### Goal

Turn the v1.0 system engine into a deep learning product by adding high-quality curriculum and resource packs.

### V2.0 Deliverables

- Full A2-C2 grammar roadmap with lessons, examples, drills, and checklists.
- Vocabulary packs by CEFR level, frequency, topic, collocation, and developer context.
- Speaking prompt packs for daily life, work, interviews, projects, opinions, and debates.
- Writing prompt packs for diaries, emails, bug reports, project updates, essays, and professional messages.
- Listening resource library with CEFR tags, transcript links, shadowing tasks, and comprehension prompts.
- External resource entries for trusted sites, videos, podcasts, articles, docs, and exercises.
- Resource recommendation engine connected to weak skills and due reviews.
- Content coverage dashboard showing which CEFR skills have enough lessons and which are missing.
- Lesson authoring guide and pack template.
- Content QA checks for duplicate IDs, missing checklists, missing production tasks, weak examples, and invalid CEFR mapping.

### V2.0 Content Pack Format

Each pack should include:

- Manifest with name, version, author, target levels, target tracks, and license.
- Lessons.
- Exercises.
- Prompts.
- Resource links.
- Review drills.
- Tags for CEFR, skill, topic, and use case.

### V2.0 Acceptance Criteria

- The learner can install at least one full level pack.
- The app can recommend lessons and resources from installed packs.
- Coverage reports show lesson/resource density per CEFR level and skill.
- Resources can be scheduled into daily plans.
- Lesson packs can be updated without resetting learner progress.
- Content validation prevents broken packs from being imported.
