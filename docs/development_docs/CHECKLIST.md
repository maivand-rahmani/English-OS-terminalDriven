# Development Checklist

Use this checklist as the implementation tracker for English OS 2.0.

## 0. Project Foundation

- [ ] Create `package.json`.
- [ ] Set `"type": "module"`.
- [ ] Add TypeScript.
- [ ] Add `tsx`.
- [ ] Add `tsconfig.json`.
- [ ] Add source directory.
- [ ] Add test directory.
- [ ] Add `.gitignore`.
- [ ] Add `README.md`.
- [ ] Add CLI binary entry in `package.json`.
- [ ] Confirm `npm run typecheck` works.
- [ ] Confirm `npm test` works.

## 1. Dependencies

- [ ] Install `commander`.
- [ ] Install `ink`.
- [ ] Install `react`.
- [ ] Install `zod`.
- [ ] Install `ai`.
- [ ] Install `@ai-sdk/openai-compatible`.
- [ ] Install `chalk`.
- [ ] Install `ora`.
- [ ] Install `ink-text-input`.
- [ ] Install `ink-select-input`.
- [ ] Install `ink-spinner`.
- [ ] Install `ink-table`.
- [ ] Install `date-fns`.
- [ ] Install `nanoid`.
- [ ] Install `string-width`.
- [ ] Install `wrap-ansi`.
- [ ] Install dev dependency `vitest`.
- [ ] Install dev dependency `ink-testing-library`.
- [ ] Install dev dependency `execa`.
- [ ] Install dev dependency `mock-stdin`.
- [ ] Install dev dependency `eslint`.
- [ ] Install dev dependency `prettier`.
- [ ] Install dev dependency `@types/node`.

## 2. CLI Entrypoint

- [ ] Create `src/cli.tsx`.
- [ ] Configure Commander app name as `eng`.
- [ ] Add version output.
- [ ] Add global `--data-dir` option.
- [ ] Add global `--no-color` support if practical.
- [ ] Add `eng` default dashboard launch.
- [ ] Add `eng --help`.
- [ ] Add unknown command handling.
- [ ] Add consistent error formatting.
- [ ] Add non-zero exit codes for failed commands.

## 3. Commands

- [ ] Implement `eng start`.
- [ ] Implement `eng lesson <topic>`.
- [ ] Implement `eng practice [track]`.
- [ ] Implement `eng speak`.
- [ ] Implement `eng write`.
- [ ] Implement `eng log`.
- [ ] Implement `eng stats`.
- [ ] Implement `eng review`.
- [ ] Implement `eng config`.
- [ ] Implement `eng content list`.
- [ ] Implement `eng content validate <path>`.
- [ ] Implement `eng content import <path>`.
- [ ] Implement `eng content info <pack-id>`.
- [ ] Add help text for every command.
- [ ] Add examples for every command.

## 4. Storage

- [ ] Create data directory resolver.
- [ ] Default data directory to `~/.english-os`.
- [ ] Support custom data directory for tests.
- [ ] Create JSON read helper.
- [ ] Create JSON write helper.
- [ ] Use atomic write pattern.
- [ ] Add backup behavior for invalid JSON.
- [ ] Add profile store.
- [ ] Add progress store.
- [ ] Add sessions store.
- [ ] Add mistakes store.
- [ ] Add reviews store.
- [ ] Add AI feedback store.
- [ ] Add config store.
- [ ] Ensure first run creates files.
- [ ] Ensure missing files are recreated.
- [ ] Ensure invalid data is validated and repaired safely.

## 5. Schemas

- [ ] Add CEFR enum: A2, B1, B2, C1, C2.
- [ ] Add skill track enum: grammar, vocabulary, listening, speaking, writing.
- [ ] Add learner profile schema.
- [ ] Add config schema.
- [ ] Add lesson schema.
- [ ] Add exercise schema.
- [ ] Add production task schema.
- [ ] Add progress schema.
- [ ] Add session schema.
- [ ] Add mistake schema.
- [ ] Add AI feedback schema.
- [ ] Add review schema.
- [ ] Add score event schema.
- [ ] Add tests for valid fixtures.
- [ ] Add tests for invalid fixtures.

## 6. Curriculum

- [ ] Create curriculum registry.
- [ ] Create content pack manifest schema.
- [ ] Create content pack loader.
- [ ] Create content pack validator.
- [ ] Create content pack import flow.
- [ ] Create content pack update strategy.
- [ ] Add topic alias lookup.
- [ ] Add prerequisite lookup.
- [ ] Add level filtering.
- [ ] Add track filtering.
- [ ] Add weak-skill lesson selector.
- [ ] Add due review selector.
- [ ] Add empty-library state when no packs are installed.
- [ ] Add internal test fixtures for lesson/practice tests.
- [ ] Ensure test fixtures are not marketed as product curriculum.
- [ ] Add lesson content validation test.

## 7. Lesson Experience

- [ ] Render lesson title.
- [ ] Render CEFR level.
- [ ] Render skill track.
- [ ] Render estimated minutes.
- [ ] Render English explanation.
- [ ] Render Russian hint when available.
- [ ] Render examples.
- [ ] Render exercises.
- [ ] Render checklist.
- [ ] Allow checklist completion.
- [ ] Save checklist state.
- [ ] Save exercise attempts.
- [ ] Update score after lesson work.
- [ ] Handle unknown topic with suggestions.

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

- [ ] Add score event model.
- [ ] Add score calculation.
- [ ] Add checklist completion scoring.
- [ ] Add exercise accuracy scoring.
- [ ] Add speaking output scoring.
- [ ] Add writing output scoring.
- [ ] Add review scoring.
- [ ] Add mistake severity impact.
- [ ] Add score clamping between 0 and 100.
- [ ] Add CEFR level estimate per skill.
- [ ] Add overall level estimate.
- [ ] Add weak spot detection.
- [ ] Add explanation for score changes.
- [ ] Test all scoring paths.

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

- [ ] Store mistake original text.
- [ ] Store correction.
- [ ] Store explanation.
- [ ] Store skill track.
- [ ] Store topic ID when known.
- [ ] Store severity.
- [ ] Store pattern tags.
- [ ] Store resolved state.
- [ ] Add mistake list view.
- [ ] Add mistake review prompt.
- [ ] Allow resolving mistakes.
- [ ] Surface repeated mistake patterns.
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

- [ ] Create app frame.
- [ ] Create theme file.
- [ ] Create skill bar component.
- [ ] Create status panel component.
- [ ] Create command hint component.
- [ ] Create today plan component.
- [ ] Create weak spot component.
- [ ] Create due review component.
- [ ] Create output status component.
- [ ] Support keyboard navigation.
- [ ] Support `q` to quit.
- [ ] Support Ctrl+C.
- [ ] Render dashboard at launch.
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

- [ ] Storage tests.
- [ ] Schema tests.
- [ ] Curriculum tests.
- [ ] Scoring tests.
- [ ] Daily plan tests.
- [ ] Review scheduling tests.
- [ ] AI parsing tests.
- [ ] CLI help smoke test.
- [ ] `eng start` smoke test.
- [ ] `eng lesson <fixture-lesson-id>` smoke test.
- [ ] `eng stats` smoke test.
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

- [ ] Fresh install works.
- [ ] First run creates local data files.
- [ ] `eng` opens dashboard.
- [ ] `eng start` shows daily plan.
- [ ] `eng content list` works.
- [ ] `eng content validate <path>` works.
- [ ] `eng content import <path>` works.
- [ ] `eng lesson <lesson-id-from-installed-pack>` opens an imported lesson.
- [ ] `eng practice grammar` works.
- [ ] `eng speak` completes transcript flow.
- [ ] `eng write` completes writing flow.
- [ ] `eng log` saves manual session.
- [ ] `eng stats` shows updated progress.
- [ ] App works without API key.
- [ ] App uses AI when API key is configured.
- [ ] App handles no installed lesson packs gracefully.
- [ ] App supports adding lesson packs after v1.0 without code changes.
- [ ] Tests pass.
- [ ] Typecheck passes.
- [ ] No secrets are committed.
- [ ] User data is not stored in the repository.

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
