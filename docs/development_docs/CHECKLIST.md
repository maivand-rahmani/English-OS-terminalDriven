# Development Checklist

Use this checklist as the implementation tracker for English OS 2.0.

## 0. Project Foundation

- [x] Create `package.json`.
- [x] Set `"type": "module"`.
- [x] Add TypeScript.
- [x] Add `tsx`.
- [x] Add `tsconfig.json`.
- [x] Add source directory.
- [x] Add test directory.
- [x] Add `.gitignore`.
- [x] Add `README.md`.
- [x] Add CLI binary entry in `package.json`.
- [x] Confirm `npm run typecheck` works.
- [x] Confirm `npm test` works.

## 1. Dependencies

- [x] Install `commander`.
- [x] Install `ink`.
- [x] Install `react`.
- [x] Install `zod`.
- [x] Install `ai`.
- [x] Install `@ai-sdk/openai-compatible`.
- [x] Install `chalk`.
- [x] Install `ora`.
- [x] Install `ink-text-input`.
- [x] Install `ink-select-input`.
- [x] Install `ink-spinner`.
- [x] Install `ink-table`.
- [x] Install `date-fns`.
- [x] Install `nanoid`.
- [x] Install `string-width`.
- [x] Install `wrap-ansi`.
- [x] Install dev dependency `vitest`.
- [x] Install dev dependency `ink-testing-library`.
- [x] Install dev dependency `execa`.
- [x] Install dev dependency `mock-stdin`.
- [x] Install dev dependency `eslint`.
- [x] Install dev dependency `prettier`.
- [x] Install dev dependency `@types/node`.

## 2. CLI Entrypoint

- [x] Create `src/cli.tsx`.
- [x] Configure Commander app name as `eng`.
- [x] Add version output.
- [x] Add global `--data-dir` option.
- [x] Add global `--no-color` support.
- [x] Add `eng` default dashboard launch.
- [x] Add `eng --help`.
- [x] Add unknown command handling.
- [x] Add consistent error formatting (format.ts + chalk integration).
- [x] Add non-zero exit codes for failed commands.

## 3. Commands

- [x] Implement `eng start`.
- [x] Implement `eng lesson <topic>`.
- [x] Implement `eng practice [track]`.
- [x] Implement `eng speak`.
- [x] Implement `eng write`.
- [x] Implement `eng log`.
- [x] Implement `eng stats`.
- [x] Implement `eng review`.
- [x] Implement `eng config`.
- [x] Implement `eng content list`.
- [x] Implement `eng content validate <path>`.
- [x] Implement `eng content import <path>`.
- [x] Implement `eng content info <pack-id>`.
- [x] Add help text for every command.
- [x] Add examples for every command.

## 4. Storage

- [x] Create data directory resolver.
- [x] Default data directory to `~/.english-os`.
- [x] Support custom data directory for tests.
- [x] Create JSON read helper.
- [x] Create JSON write helper.
- [x] Use atomic write pattern.
- [x] Add backup behavior for invalid JSON.
- [x] Add profile store.
- [x] Add progress store.
- [x] Add sessions store.
- [x] Add mistakes store.
- [x] Add reviews store.
- [x] Add AI feedback store.
- [x] Add config store.
- [x] Ensure first run creates files.
- [x] Ensure missing files are recreated.
- [x] Ensure invalid data is validated and repaired safely.

## 5. Schemas

- [x] Add CEFR enum: A2, B1, B2, C1, C2.
- [x] Add skill track enum: grammar, vocabulary, listening, speaking, writing.
- [x] Add learner profile schema.
- [x] Add config schema.
- [x] Add lesson schema.
- [x] Add exercise schema.
- [x] Add production task schema.
- [x] Add progress schema.
- [x] Add session schema.
- [x] Add mistake schema.
- [x] Add AI feedback schema.
- [x] Add review schema.
- [x] Add score event schema.
- [x] Add tests for valid fixtures.
- [x] Add tests for invalid fixtures.

## 6. Curriculum

- [x] Create curriculum registry.
- [x] Create content pack manifest schema.
- [x] Create content pack loader.
- [x] Create content pack validator.
- [x] Create content pack import flow.
- [x] Create content pack update strategy (version detection, merge/overwrite, progress preservation).
- [x] Add topic alias lookup.
- [x] Add prerequisite lookup.
- [x] Add level filtering.
- [x] Add track filtering.
- [x] Add weak-skill lesson selector.
- [x] Add due review selector (getDueTopics).
- [x] Add empty-library state when no packs are installed.
- [x] Add internal test fixtures for lesson/practice tests.
- [x] Ensure test fixtures are not marketed as product curriculum.
- [x] Add lesson content validation test.

## 7. Lesson Experience

- [x] Render lesson title.
- [x] Render CEFR level.
- [x] Render skill track.
- [x] Render estimated minutes.
- [x] Render English explanation.
- [x] Render Russian hint when available.
- [x] Render examples.
- [x] Render exercises.
- [x] Allow checklist completion with state persistence.
- [x] Save checklist state.
- [x] Save exercise attempts via `--done` flag.
- [x] Update score after lesson work.
- [x] Handle unknown topic with suggestions.

## 8. Daily Plan

- [x] Generate plan from profile and progress.
- [x] Include grammar practice task.
- [x] Include vocabulary practice task.
- [x] Include review task (when mistakes are due).
- [x] Include speaking or writing output.
- [x] Include estimated minutes.
- [x] Prefer weak skills.
- [x] Prefer due reviews.
- [x] Persist today’s plan to plan.json.
- [x] Reuse plan on same day unless refreshed.
- [x] Add `--refresh` option to regenerate plan.
- [x] Test that plan always includes output.

## 9. Progress And Scoring

- [x] Add score event model.
- [x] Add score calculation.
- [x] Add checklist completion scoring.
- [x] Add exercise accuracy scoring.
- [x] Add speaking output scoring.
- [x] Add writing output scoring.
- [x] Add review scoring.
- [x] Add mistake severity impact.
- [x] Add score clamping between 0 and 100.
- [x] Add CEFR level estimate per skill.
- [x] Add overall level estimate.
- [x] Add weak spot detection.
- [x] Add explanation for score changes.
- [x] Test all scoring paths.

## 10. Speaking Mode

- [x] Select speaking prompt by level.
- [x] Select speaking prompt by weak topic.
- [x] Show preparation instructions.
- [x] Show timer target.
- [x] Implement timer.
- [x] Accept transcript input.
- [x] Save transcript metadata.
- [x] Call AI feedback when configured.
- [x] Show offline fallback when no API key exists.
- [x] Parse AI feedback.
- [x] Store AI feedback.
- [x] Extract mistakes.
- [x] Update speaking score.
- [x] Mark daily output as done.
- [x] Test missing API key flow.
- [x] Test AI feedback success flow with mock.
- [x] Test AI failure flow with mock.

## 11. Writing Mode

- [x] Select writing prompt by level.
- [x] Support short answer input.
- [x] Support multi-line input.
- [x] Save writing response.
- [x] Call AI correction when configured.
- [x] Show corrected version.
- [x] Show top issues.
- [x] Show vocabulary upgrades.
- [x] Extract mistakes.
- [x] Update writing score.
- [x] Count writing words.
- [x] Mark daily output as done.
- [x] Test offline flow.
- [x] Test AI correction flow with mock.

## 12. Mistakes

- [x] Store mistake original text.
- [x] Store correction.
- [x] Store explanation.
- [x] Store skill track.
- [x] Store topic ID when known.
- [x] Store severity.
- [x] Store pattern tags.
- [x] Store resolved state.
- [x] Add mistake list view (eng review + TUI ReviewScreen).
- [x] Add mistake review prompt (via `eng review --interactive`).
- [x] Allow resolving mistakes (via API).
- [x] Surface repeated mistake patterns (via API).
- [x] Include mistakes in weekly review.

## 13. Review System

- [x] Add due date calculation (isDue with severity-based intervals).
- [x] Add review intervals (1/3/7 days for high/medium/low).
- [x] Add due mistake selector (getDueItems by isDue).
- [x] Add due topic selector (getDueTopics in selectors.ts).
- [x] Add quick recall review (interactive mistake walk-through with R/A prompts).
- [x] Add weekly summary (generateWeeklySummary with recommendations).
- [x] Add output-days summary.
- [x] Add weak-skill summary.
- [x] Add next-week recommendation.
- [x] Save review result (reviews.json with resolved/failed IDs).
- [x] Test due item selection.

## 14. TUI Dashboard

- [x] Create app frame.
- [x] Create theme file.
- [x] Create skill bar component.
- [x] Create status panel component.
- [x] Create command hint component.
- [x] Create today plan component.
- [x] Create weak spot component.
- [x] Create due review component.
- [x] Create output status component.
- [x] Support keyboard navigation.
- [x] Support `q` to quit.
- [x] Support Ctrl+C.
- [x] Render dashboard at launch.
- [x] Test dashboard snapshot.
- [x] Test narrow terminal snapshot (content verification at narrow width).

## 15. TUI Screens

- [x] Dashboard screen.
- [x] Lesson screen (LessonDetailScreen with checklist).
- [x] Practice screen (ModeScreen with CLI guidance).
- [x] Speak screen (prompt, feedback display, CLI instruction).
- [x] Write screen (prompt, feedback display, CLI instruction).
- [x] Log screen (recent sessions, CLI instruction).
- [x] Stats screen (skill scores, weekly stats, weak topics, recommended action).
- [x] Review screen (due mistakes by track, weekly summary, recommendations).
- [x] Config screen (all settings displayed, CLI editing instruction).
- [x] Empty state screens (onboarding, no lessons, no progress, no sessions, no feedback).
- [x] Error state screens (config load errors handled via try/catch with fallback messages).
- [x] Loading state screens (async data loading with loading/loaded/error states).

## 16. Terminal Design Quality

- [x] Use consistent borders (borderStyle="round" with theme.secondary across all screens).
- [x] Use consistent spacing (paddingX=1 outer, paddingX=1 inner panels, marginTop=1 between sections).
- [x] Use skill colors consistently (theme.success/warning/error/focus/info/secondary).
- [x] Use readable contrast (green=success, yellow=warning, red=error, cyan=focus, gray=secondary).
- [x] Avoid text overlap (flexDirection layout, useWindowSize responsive, no fixed widths).
- [x] Avoid overflowing long lines (text wrapped in Ink Text component, CLI output is concise).
- [x] Wrap long explanations (lesson explanations wrapped via Text component).
- [x] Keep panels readable at 80 columns (useWindowSize with isWide routing, responsive).
- [x] Keep core commands useful without TUI (all CLI commands are independent of TUI).
- [x] Keep output calm and focused (no ASCII art, no decorative elements, concise labels).
- [x] Avoid decorative noise (no emojis except functional checkmarks).

## 17. AI Provider

- [x] Create provider module.
- [x] Read `ENGLISH_OS_API_KEY`.
- [x] Read `ENGLISH_OS_AI_BASE_URL`.
- [x] Read `ENGLISH_OS_AI_MODEL`.
- [x] Default base URL to `https://opencode.ai/zen/go/v1`.
- [x] Default model to `deepseek-v4-flash`.
- [x] Return disabled state when key is missing.
- [x] Add provider health command or config display.
- [x] Normalize AI errors.
- [x] Never log API key.

## 18. AI Prompts

- [x] Create speaking feedback prompt.
- [x] Create writing feedback prompt.
- [x] Create grammar explanation prompt.
- [x] Create weekly review prompt.
- [x] Ask for structured JSON.
- [x] Validate AI JSON with Zod.
- [x] Add fallback parser or fallback message.
- [x] Render feedback as friendly terminal output.
- [x] Test invalid JSON.
- [x] Test partial JSON.

## 19. Stats

- [x] Show overall CEFR level.
- [x] Show CEFR level per skill.
- [x] Show 0-100 skill scores.
- [x] Show completed topics.
- [x] Show in-progress topics.
- [x] Show streak.
- [x] Show weekly minutes.
- [x] Show output days this week.
- [x] Show speaking minutes.
- [x] Show writing words.
- [x] Show top weak topics.
- [x] Show recommended next action.

## 20. Config

- [x] Show current config.
- [x] Set daily goal minutes.
- [x] Set AI enabled.
- [x] Set AI base URL.
- [x] Set AI model.
- [x] Set UI language mode.
- [x] Show data directory.
- [x] Validate config changes.
- [x] Avoid writing secrets to config.

## 21. Tests

- [x] Storage tests.
- [x] Schema tests.
- [x] Curriculum tests.
- [x] Scoring tests.
- [x] Daily plan tests (12 tests in tests/planner/generate.test.ts).
- [x] Review scheduling tests (21 tests in tests/review/intervals.test.ts + scheduler.test.ts).
- [x] AI parsing tests.
- [x] TUI component tests.
- [x] Mistakes module tests.
- [x] Exercise runner tests.
- [x] CLI help smoke test.
- [x] `eng start` smoke test.
- [x] `eng lesson <fixture-lesson-id>` smoke test.
- [x] `eng stats` smoke test.
- [x] `eng practice` smoke test.
- [x] `eng lesson --done` smoke test.
- [x] Dashboard snapshot test.
- [x] Narrow terminal snapshot test.

## 22. Documentation

- [x] Root README explains installation.
- [x] Root README explains API key setup.
- [x] Root README shows command examples.
- [x] Root README explains offline mode.
- [x] Developer docs explain architecture (docs/dev/ARCHITECTURE.md).
- [x] Developer docs explain scoring (docs/dev/SCORING.md).
- [x] Developer docs explain content format (docs/dev/CONTENT_FORMAT.md).
- [x] Developer docs explain AI provider (docs/dev/AI_PROVIDER.md).
- [x] Developer docs explain testing (docs/dev/TESTING.md).

## 23. V1.0 Acceptance

- [x] First run creates local data files.
- [x] `eng` opens dashboard.
- [x] `eng start` shows daily plan.
- [x] `eng content list` works.
- [x] `eng content validate <path>` works.
- [x] `eng content import <path>` works.
- [x] `eng lesson <lesson-id-from-installed-pack>` opens a lesson from an imported pack.
- [x] `eng practice grammar` works.
- [x] `eng speak` completes transcript flow.
- [x] `eng write` completes writing flow.
- [x] `eng log` saves manual session.
- [x] `eng stats` shows updated progress.
- [x] App works without API key.
- [x] App uses AI when API key is configured.
- [x] App handles no installed lesson packs gracefully (CLI shows helpful message, TUI shows empty state).
- [x] App supports adding lesson packs after v1.0 without code changes (content import/validate/list all work).
- [x] Tests pass.
- [x] Typecheck passes.
- [x] No secrets are committed.
- [x] User data is not stored in the repository.

## 24. V2 Curriculum And Resources

- [ ] Create full A2 grammar pack.
- [ ] Create full B1 grammar pack.
- [ ] Create full B2 grammar pack.
- [ ] Create full C1 grammar pack.
- [ ] Create full C2 grammar pack.
- [ ] Create A2-C2 vocabulary packs.
- [ ] Create developer English vocabulary pack.
- [ ] Create speaking prompt packs.
- [ ] Create writing prompt packs.
- [ ] Create listening resource packs.
- [ ] Add external resource schema.
- [ ] Add resource quality fields: source, CEFR, duration, transcript, task type.
- [ ] Add resource scheduling into daily plans.
- [ ] Add CEFR coverage dashboard.
- [ ] Add content authoring template.
- [ ] Add content QA checks for duplicate IDs.
- [ ] Add content QA checks for missing checklists.
- [ ] Add content QA checks for missing production tasks.
- [ ] Add content QA checks for weak or missing examples.
- [ ] Add pack update migration tests.
- [ ] Add resource recommendation tests.



