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
- [ ] Add `README.md`.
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
- [ ] Add global `--no-color` support if practical.
- [x] Add `eng` default dashboard launch.
- [x] Add `eng --help`.
- [x] Add unknown command handling.
- [ ] Add consistent error formatting.
- [x] Add non-zero exit codes for failed commands.

## 3. Commands

- [x] Implement `eng start`.
- [x] Implement `eng lesson <topic>`.
- [x] Implement `eng practice [track]`.
- [ ] Implement `eng speak`.
- [ ] Implement `eng write`.
- [x] Implement `eng log`.
- [x] Implement `eng stats`.
- [ ] Implement `eng review`.
- [x] Implement `eng config`.
- [x] Implement `eng content list`.
- [x] Implement `eng content validate <path>`.
- [x] Implement `eng content import <path>`.
- [x] Implement `eng content info <pack-id>`.
- [x] Add help text for every command.
- [ ] Add examples for every command.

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
- [ ] Create content pack update strategy.
- [x] Add topic alias lookup.
- [x] Add prerequisite lookup.
- [x] Add level filtering.
- [x] Add track filtering.
- [ ] Add weak-skill lesson selector.
- [ ] Add due review selector.
- [x] Add empty-library state when no packs are installed.
- [x] Add internal test fixtures for lesson/practice tests.
- [x] Ensure test fixtures are not marketed as product curriculum.
- [x] Add lesson content validation test.

## 7. Lesson Experience

- [ ] Render lesson title.
- [ ] Render CEFR level.
- [ ] Render skill track.
- [ ] Render estimated minutes.
- [ ] Render English explanation.
- [ ] Render Russian hint when available.
- [ ] Render examples.
- [x] Render exercises.
- [ ] Allow checklist completion.
- [ ] Save checklist state.
- [x] Save exercise attempts via `--done` flag.
- [x] Update score after lesson work.
- [x] Handle unknown topic with suggestions.

## 8. Daily Plan

- [ ] Generate plan from profile and progress.
- [ ] Include grammar task.
- [ ] Include vocabulary task.
- [ ] Include review task.
- [ ] Include speaking or writing output.
- [ ] Include estimated minutes.
- [ ] Prefer weak skills.
- [ ] Prefer due reviews.
- [ ] Persist today’s plan.
- [ ] Reuse plan on same day unless refreshed.
- [ ] Add `--refresh` option to regenerate plan.
- [ ] Test that plan always includes output.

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

- [ ] Select speaking prompt by level.
- [ ] Select speaking prompt by weak topic.
- [ ] Show preparation instructions.
- [ ] Show timer target.
- [ ] Implement timer.
- [ ] Accept transcript input.
- [ ] Save transcript metadata.
- [ ] Call AI feedback when configured.
- [ ] Show offline fallback when no API key exists.
- [ ] Parse AI feedback.
- [ ] Store AI feedback.
- [ ] Extract mistakes.
- [ ] Update speaking score.
- [ ] Mark daily output as done.
- [ ] Test missing API key flow.
- [ ] Test AI feedback success flow with mock.
- [ ] Test AI failure flow with mock.

## 11. Writing Mode

- [ ] Select writing prompt by level.
- [ ] Support short answer input.
- [ ] Support multi-line input.
- [ ] Save writing response.
- [ ] Call AI correction when configured.
- [ ] Show corrected version.
- [ ] Show top issues.
- [ ] Show vocabulary upgrades.
- [ ] Extract mistakes.
- [ ] Update writing score.
- [ ] Count writing words.
- [ ] Mark daily output as done.
- [ ] Test offline flow.
- [ ] Test AI correction flow with mock.

## 12. Mistakes

- [x] Store mistake original text.
- [x] Store correction.
- [x] Store explanation.
- [x] Store skill track.
- [x] Store topic ID when known.
- [x] Store severity.
- [x] Store pattern tags.
- [x] Store resolved state.
- [ ] Add mistake list view.
- [ ] Add mistake review prompt.
- [x] Allow resolving mistakes (via API).
- [x] Surface repeated mistake patterns (via API).
- [ ] Include mistakes in weekly review.

## 13. Review System

- [ ] Add due date calculation.
- [ ] Add review intervals.
- [ ] Add due mistake selector.
- [ ] Add due topic selector.
- [ ] Add quick recall review.
- [ ] Add weekly summary.
- [ ] Add output-days summary.
- [ ] Add weak-skill summary.
- [ ] Add next-week recommendation.
- [ ] Save review result.
- [ ] Test due item selection.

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
- [ ] Test dashboard snapshot.
- [ ] Test narrow terminal snapshot.

## 15. TUI Screens

- [ ] Dashboard screen.
- [ ] Lesson screen.
- [ ] Practice screen.
- [ ] Speak screen.
- [ ] Write screen.
- [ ] Log screen.
- [ ] Stats screen.
- [ ] Review screen.
- [ ] Config screen.
- [ ] Empty state screens.
- [ ] Error state screens.
- [ ] Loading state screens.

## 16. Terminal Design Quality

- [ ] Use consistent borders.
- [ ] Use consistent spacing.
- [ ] Use skill colors consistently.
- [ ] Use readable contrast.
- [ ] Avoid text overlap.
- [ ] Avoid overflowing long lines.
- [ ] Wrap long explanations.
- [ ] Keep panels readable at 80 columns.
- [ ] Keep core commands useful without TUI.
- [ ] Keep output calm and focused.
- [ ] Avoid decorative noise.

## 17. AI Provider

- [ ] Create provider module.
- [ ] Read `ENGLISH_OS_API_KEY`.
- [ ] Read `ENGLISH_OS_AI_BASE_URL`.
- [ ] Read `ENGLISH_OS_AI_MODEL`.
- [ ] Default base URL to `https://opencode.ai/zen/go/v1`.
- [ ] Default model to `deepseek-v4-flash`.
- [ ] Return disabled state when key is missing.
- [ ] Add provider health command or config display.
- [ ] Normalize AI errors.
- [ ] Never log API key.

## 18. AI Prompts

- [ ] Create speaking feedback prompt.
- [ ] Create writing feedback prompt.
- [ ] Create grammar explanation prompt.
- [ ] Create weekly review prompt.
- [ ] Ask for structured JSON.
- [ ] Validate AI JSON with Zod.
- [ ] Add fallback parser or fallback message.
- [ ] Render feedback as friendly terminal output.
- [ ] Test invalid JSON.
- [ ] Test partial JSON.

## 19. Stats

- [ ] Show overall CEFR level.
- [ ] Show CEFR level per skill.
- [ ] Show 0-100 skill scores.
- [ ] Show completed topics.
- [ ] Show in-progress topics.
- [ ] Show streak.
- [ ] Show weekly minutes.
- [ ] Show output days this week.
- [ ] Show speaking minutes.
- [ ] Show writing words.
- [ ] Show top weak topics.
- [ ] Show recommended next action.

## 20. Config

- [ ] Show current config.
- [ ] Set daily goal minutes.
- [ ] Set AI enabled.
- [ ] Set AI base URL.
- [ ] Set AI model.
- [ ] Set UI language mode.
- [ ] Show data directory.
- [ ] Validate config changes.
- [ ] Avoid writing secrets to config.

## 21. Tests

- [x] Storage tests.
- [x] Schema tests.
- [x] Curriculum tests.
- [x] Scoring tests.
- [ ] Daily plan tests.
- [ ] Review scheduling tests.
- [ ] AI parsing tests.
- [x] TUI component tests.
- [x] Mistakes module tests.
- [x] Exercise runner tests.
- [x] CLI help smoke test.
- [x] `eng start` smoke test.
- [x] `eng lesson <fixture-lesson-id>` smoke test.
- [x] `eng stats` smoke test.
- [x] `eng practice` smoke test.
- [x] `eng lesson --done` smoke test.
- [ ] Dashboard snapshot test.
- [ ] Narrow terminal snapshot test.

## 22. Documentation

- [ ] Root README explains installation.
- [ ] Root README explains API key setup.
- [ ] Root README shows command examples.
- [ ] Root README explains offline mode.
- [ ] Developer docs explain architecture.
- [ ] Developer docs explain scoring.
- [ ] Developer docs explain content format.
- [ ] Developer docs explain AI provider.
- [ ] Developer docs explain testing.

## 23. V1.0 Acceptance

- [x] First run creates local data files.
- [x] `eng` opens dashboard.
- [x] `eng start` shows daily plan.
- [x] `eng content list` works.
- [x] `eng content validate <path>` works.
- [x] `eng content import <path>` works.
- [x] `eng lesson <lesson-id-from-installed-pack>` opens a lesson from an imported pack.
- [x] `eng practice grammar` works.
- [ ] `eng speak` completes transcript flow.
- [ ] `eng write` completes writing flow.
- [ ] `eng log` saves manual session.
- [ ] `eng stats` shows updated progress.
- [ ] App works without API key.
- [ ] App uses AI when API key is configured.
- [ ] App handles no installed lesson packs gracefully.
- [ ] App supports adding lesson packs after v1.0 without code changes.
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
