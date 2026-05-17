> Last updated: 2026-05-10

> Historical draft only. The active TUI checklist now lives in `apps/tui-app/docs/CHECKLIST.md`.
> Use this file for archive/reference, not for current implementation planning.
> Some paths below are historical and do not reflect the current doc layout.

# English OS 2.0 — Development Checklist

> ## 🟢 V1.0: Complete ✓
> All V1.0 system engine features are implemented and verified.
> V1.0 Acceptance criteria (Section 23) are fully met.

> ## 🟡 V2.0: Active Development
> V2.0 transforms English OS from a lesson runner into a programmable adaptive language-learning operating system.
> See Section 24 for the full V2.0 plan.

---

Use this checklist as the implementation tracker for English OS 2.0.

<!-- ARCHIVE: DO NOT MODIFY — V1.0 Complete -->
<details>
<summary>V1.0 Complete ✓ (click to expand)</summary>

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
- [x] Developer docs explain architecture (now consolidated under `apps/tui-app/docs/` and `docs/core/ENGINE.md`).
- [x] Developer docs explain scoring (now consolidated under `docs/core/ENGINE.md`).
- [x] Developer docs explain content format (now consolidated under `docs/core/ENGINE.md`).
- [x] Developer docs explain AI provider (now consolidated under `docs/core/ENGINE.md`).
- [x] Developer docs explain testing (now under `apps/tui-app/docs/TESTING.md`).

## 23. V1.0 Acceptance (Complete ✓)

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
</details>

## 24. V2 Curriculum And Resources

## English OS 2.0 — Master Architecture Plan

> From a lesson runner → to a programmable adaptive language-learning operating system.



## Core Architectural Philosophy

### V1 Mental Model

Lesson → Completion → Progress

This is shallow progress tracking.

---

### V2 Mental Model

Concept → Mastery → Retention → Adaptation

Lessons become:

* delivery vehicles
* containers
* interfaces to concepts

The system must understand:

* what the learner knows
* what the learner struggles with
* what is forgotten
* what is prerequisite knowledge
* what should be reviewed next



## Phase Map

| Phase | Name                     | Priority     | Goal                                |
| ----- | ------------------------ | ------------ | ----------------------------------- |
| 1     | Foundation Stabilization | � Critical  | Make architecture scalable          |
| 2     | Concept System           | � Critical  | Replace lesson-centric logic        |
| 3     | Curriculum Production    | � Critical  | Build actual educational content    |
| 4     | Planner Intelligence     | � High      | Adaptive scheduling                 |
| 5     | AI Validation            | � High      | Semantic correctness checking       |
| 6     | Resource System          | ⚡ Medium     | Listening/video/article integration |
| 7     | Analytics & Calibration  | ⚡ Medium     | Real mastery tracking               |
| 8     | Authoring Ecosystem      | � Long-term | Multi-author curriculum creation    |

---

## ✅ Phase 1 — Foundation Stabilization

## Objective

Transform the architecture from:

```txt
disk-scanned static content
```

into:

```txt
indexed scalable content infrastructure
```

---

### 1.1 Build Content Registry

## Goal

Eliminate O(n) full content scans.

---

## Required Structures

```ts
class ContentRegistry {
  packsById
  lessonsById
  conceptsById
  lessonsByTrack
  lessonsByLevel
  lessonsByConcept
  exercisesByLesson
}
```

---

## Checklist

* [x] Create in-memory registry
* [x] Load once at startup
* [x] Rebuild on import/remove
* [ ] Add lazy loading (deferred — lightweight build is fast enough for CLI startup)
* [x] Add cache invalidation (staleness check via packRegistry.ts)
* [x] Add startup index generation
* [x] Add integrity verification (integrityCheck method)
* [x] Add duplicate ID protection (packId must match manifest.id)
* [x] Add registry serialization (toSnapshot + saveRegistryToCache)

---

### 1.2 Add Pack Registry

## Goal

Fast startup + metadata indexing.

---

## registry.json

```json
{
  "packs": [],
  "lessonCounts": {},
  "tracks": {},
  "levels": {}
}
```

---

## Checklist

* [x] Auto-generate registry (serialized from ContentRegistry)
* [x] Update on import/remove (rebuild after import in content.ts)
* [x] Track installed versions
* [x] Track pack dependencies (stored in registry snapshot)
* [x] Track lesson totals
* [ ] Track concept coverage (waiting on Phase 2 concept system)

---

### 1.3 Circular Dependency Detection

## Goal

Prevent invalid prerequisite graphs.

---

## Tasks

* [x] DFS cycle detection (3-color algorithm in dependencyCheck.ts)
* [x] Cross-pack dependency checks (detectCrossPackDeps with pack-level analysis)
* [x] Missing concept validation (detectMissingConcepts with ConceptRegistry integration)
* [x] Missing prerequisite detection (detectMissingPrereqs via graph edge analysis)
* [x] Warning vs error classification (cycles→error, missing/cross-pack→warning)

---

### 1.4 Controlled Vocabulary System

## Goal

Replace free-form tags.

---

## Example

```txt
grammar/verb-tense/present-simple
function/self-introduction
topic/travel
vocabulary/workplace
```

---

## Checklist

* [x] Create taxonomy registry (TaxonomyRegistry class with CRUD + indexing)
* [x] Add normalized IDs (Map-based, case-sensitive canonical IDs)
* [x] Add parent-child hierarchy (getChildren/getParent/getAncestors/getDescendants/getRoots)
* [x] Add aliases/synonyms (resolveAlias with first-registered-wins)
* [x] Add validation rules (orphan detection, self-reference, cycle detection)
* [x] Add topic search indexing (indexLesson/indexAllLessons with tag→taxonomy matching)
* [x] Add topic analytics (getTopicCoverage/getUncoveredTopics/getUntaggedLessons)

---

## Phase 2 — Concept System

## Objective

Move from lessons → concepts.

This is the pivotal architectural transition.

---

### 2.1 Create Concept Graph

## Concept Schema

```ts
{
  id,
  name,
  taxonomy,
  level,
  prerequisites,
  reinforces,
  contrasts,
  difficulty
}
```

---

## Checklist

* [x] Create Concept schema (Zod schema in conceptRegistry.ts)
* [x] Create concept registry (ConceptRegistry class with CRUD + module singleton)
* [x] Add prerequisite edges (getPrerequisites, getPrerequisiteChain, getDependents, isMet)
* [x] Add reinforcement edges (getReinforcements, getReinforcedBy)
* [x] Add relationship validation (validate() — edge existence, self-ref, cycles, taxonomy refs)
* [x] Add graph traversal utilities (BFS, DFS, getRelatedConcepts)
* [x] Add topological ordering (Kahn's algorithm with cycle detection)
* [x] Add concept lookup APIs (getByLevel, getByTaxonomy, search, getRootConcepts)

---

### 2.2 Add Lesson ↔ Concept Mapping

## Goal

Lessons should cover concepts.

NOT merely exist independently.

---

## Example

```json
{
  "concepts": [
    "grammar/present-simple",
    "function/routines"
  ]
}
```

---

## Checklist

* [x] Add concepts field to lessons (backward-compatible `default([])` in LessonSchema)
* [x] Validate concept existence (dependencyCheck.ts detectMissingConcepts checks concepts field + tags)
* [x] Index lessons by concept (LessonConceptIndexer class with bidirectional maps)
* [x] Add concept coverage metrics (getConceptCoverage, getAllCoverage, getCoverageDistribution)
* [x] Add concept density analysis (getLessonDensity, getConceptOverlap)

---

### 2.3 Mastery Tracking

## Goal

Track real knowledge.

---

## Example

```json
{
  "concept": "grammar/present-perfect",
  "mastery": 0.74,
  "confidence": 0.62,
  "forgettingRisk": 0.48
}
```

---

## Checklist

* [x] Add mastery scores (weighted moving average of practice scores, 0-1)
* [x] Add confidence scores (logarithmic curve based on practice count, capped 0.95)
* [x] Add decay logic (Ebbinghaus-inspired: retention = e^(-elapsed/stability))
* [x] Add retention modeling (stability = inverted difficulty * mastery multiplier)
* [x] Add per-concept history (PracticeEvent array with date, score, type, lessonId)
* [x] Add review urgency scoring (decay 50% + mastery 30% + confidence 20%)

---

## Phase 3 — Curriculum Production

## Objective

Build actual educational infrastructure.

Currently:

```txt
The engine exists.
The school does not.
```

---

### 3.1 Build Curriculum Blueprint

## CEFR Structure

```txt
A1
A2
B1
B2
C1
C2
```

Each level needs:

* grammar concepts
* vocabulary domains
* communication functions
* listening objectives
* speaking objectives
* writing objectives

---

## Checklist

* [x] Create CEFR roadmap (CurriculumBlueprint class with 5 levels A2→C2)
* [x] Define concept ordering (ConceptOrderingEntry with order, requiredForLevelUp, reviewPriority)
* [x] Define level boundaries (SkillBoundary with distinguishing features + new competencies per transition)
* [x] Define progression requirements (LevelTransition with mastery threshold, hours, days)
* [x] Define review intervals (per-level + difficulty-band Ebbinghaus-based spacing)
* [x] Define skill weighting (per-level Record<SkillTrack, number> + focus areas)

---

### 3.2 Create Lesson Standards

## Every lesson must include

* explanation
* examples
* checklist
* minimum exercises
* production task
* review hooks
* concept coverage
* difficulty distribution

---

## Checklist

* [x] Minimum 5 exercises (StandardRule min-5-exercises, severity error)
* [x] Minimum 3 examples (StandardRule min-3-examples, severity error)
* [x] Required production task (StandardRule required-production-task, severity warning)
* [x] Required common mistakes (StandardRule required-common-mistakes, severity warning)
* [x] Required concept references (StandardRule required-concept-refs, severity error)
* [x] Required estimated duration (StandardRule required-estimated-duration, severity error)
* [x] Required difficulty spread (StandardRule required-difficulty-spread, severity warning/custom)

---

### 3.3 Build Exercise Templates

## Templates

* grammar drill
* transformation
* translation
* comprehension
* listening
* pronunciation
* speaking
* writing

---

## Checklist

* [x] Create reusable templates (ExerciseTemplateRegistry with 8 built-in templates)
* [x] Add difficulty metadata (difficultyBase 1-10 per template)
* [x] Add concept metadata (template tags linkable to ConceptRegistry)
* [x] Add validation metadata (resolvePrompt, validateInstance, TemplateInstanceSchema)
* [x] Add answer alternatives (AnswerAlternative with answer variants + preferred flag)
* [x] Add distractor support (Distractor with targetMisunderstanding + explanation)

### 3.4 Cross-Module Validation

## Checklist

* [x] Curriculum blueprint alignment with ConceptRegistry (validateCurriculumAlignment)
* [x] Lesson coverage analysis via LessonConceptIndexer
* [x] Level boundary validation
* [x] Exercise template alignment with ConceptRegistry

### 3.5 CLI Commands

## Checklist

* [x] `eng curriculum show|boundaries|transitions|progress|validate`
* [x] `eng standards list|check|info`
* [x] `eng templates list|show|by-type`

---

## Phase 4 — Planner Intelligence

## Objective

Replace primitive lesson selection.

---

### 4.1 Adaptive Planner

## Inputs

* mastery
* confidence
* forgetting risk
* weak skills
* recent mistakes
* learner goals
* available time

---

## Planner Pipeline

```txt
1. Calculate concept gaps
2. Predict forgetting risk
3. Prioritize weak concepts
4. Respect prerequisites
5. Select lessons/resources
6. Generate balanced session
7. Schedule review
```

---

## Checklist

* [x] Add prerequisite enforcement (AdaptivePlanner checks concept graph — excludes concepts with unmet prereqs)
* [x] Add mastery-aware planning (prefers concepts with mastery &lt; 0.3, filters mastered &gt; 0.8)
* [x] Add review prioritization (MasteryRegistry.getDueConcepts with urgency threshold)
* [x] Add interleaving (no adjacent same-track lessons, configurable toggle)
* [x] Add session balancing (target 20% review, 40% lesson, 20% practice, 20% output)
* [x] Add fatigue control (max 2 tasks/track, max 2 tasks/concept)
* [x] Add learning goal weighting (caps at dailyGoalMinutes, profile-aware)
* [x] Add streak-independent scheduling (plan generates regardless of streak)

---

### 4.2 Difficulty Calibration

## Goal

Avoid:

* content too easy
* content too hard
* repetitive drills

---

## Checklist

* [x] Add exercise difficulty (difficulty field 1-10 on ExerciseSchema + DifficultyTracker tracking)
* [x] Track success rate (weighted moving average per concept in DifficultyTracker)
* [x] Track response time (running average avgResponseTimeMs in DifficultyTracker)
* [x] Add adaptive difficulty scaling (recommendedDifficulty adds challengeZoneOffset = +2 when successRate > 0.75)
* [x] Add challenge targeting (getOptimalChallengeZone returns ±1 around recommended)

---

## Phase 5 — AI Validation & Generation

## Objective

Use AI where deterministic systems fail.

NOT everywhere.

---

### 5.1 Semantic Validation

## AI should validate

* rewrite
* translation
* writing
* speaking
* free-answer

---

## Deterministic systems should validate

* multiple choice
* exact grammar drills
* constrained fill blanks

---

## Checklist

* [x] Add semantic rewrite evaluation
* [x] Add translation equivalence checking
* [x] Add grammar-aware scoring
* [x] Add typo tolerance
* [x] Add semantic similarity scoring
* [x] Add confidence thresholds

---

### 5.2 AI Exercise Generation

## AI can generate

* examples
* distractors
* fill blanks
* rewrite prompts
* vocabulary drills
* conversation prompts

---

## Checklist

* [x] Generate MCQ distractors
* [x] Generate examples
* [x] Generate paraphrases
* [x] Generate practice variants
* [x] Generate review exercises
* [x] Add human review pipeline

---

## Phase 6 — Resource System

## Objective

Integrate external learning materials.

---

### 6.1 Resource Schema

```ts
{
  id,
  type,
  title,
  url,
  transcript,
  level,
  concepts,
  duration
}
```

---

## Resource Types

* YouTube
* article
* podcast
* audio
* transcript
* dialogue
* pronunciation sample

---

## Checklist

* [x] Create Resource schema
* [x] Create resource packs
* [x] Add lesson-resource mapping
* [x] Add transcript support
* [x] Add listening exercises
* [x] Add resource indexing
* [x] Add watch/read scheduling

---

## Phase 7 — Analytics & Retention

## Objective

Measure actual learning.

---

### 7.1 Spaced Repetition Engine

## Move beyond fixed intervals.

Need:

* ease factor
* forgetting curve
* adaptive intervals
* confidence modeling

---

## Checklist

* [x] Add repetition count
* [x] Add recall quality scores
* [x] Add interval scaling
* [x] Add forgetting prediction
* [x] Add concept review queue

---

### 7.2 Learning Analytics

## Metrics

* concept mastery
* failure frequency
* response speed
* confidence trends
* retention trends
* curriculum bottlenecks

---

## Checklist

* [x] Build analytics pipeline
* [x] Add concept heatmaps
* [x] Add weak area detection
* [x] Add trend visualization
* [x] Add curriculum diagnostics

---

## Phase 8 — Authoring Ecosystem

## Objective

Enable scalable curriculum production.

---

### ✍️ 8.1 Content Authoring System

## Needs

* author tooling
* lesson templates
* validation UI
* curriculum review
* pack publishing

---

## Checklist

* [x] Create lesson generator
* [x] Create schema editor
* [x] Create preview tooling
* [x] Create validation dashboard
* [x] Create author guidelines
* [x] Create review workflow

---

### ✍️ 8.2 Content Quality Gates

## Automatic checks

* missing explanations
* insufficient examples
* low exercise count
* invalid concepts
* duplicate content
* difficulty imbalance

---

## Checklist

* [x] Add quality validator
* [x] Add content scoring
* [x] Add educational heuristics
* [x] Add duplicate detection
* [x] Add readability checks

---

## Schema Refactor Plan

# Lesson Schema V2

```ts
{
  id,
  title,
  level,
  track,
  concepts,
  topics,
  estimatedMinutes,
  difficulty,
  explanation,
  examples,
  exercises,
  productionTask,
  resources,
  reviewHooks,
  metadata
}
```

---

# Exercise Schema V2

```ts
{
  id,
  type,
  concepts,
  difficulty,
  prompt,
  answers,
  validation,
  explanation,
  hints,
  skillWeights,
  aiValidation
}
```

---

## Recommended Folder Architecture

```txt
content/
  packs/
    core-a1/
    core-a2/
    grammar-b1/
    listening-b2/

  registry/
    packs.json
    concepts.json
    taxonomy.json

  resources/
    youtube/
    podcasts/
    dialogues/

  concepts/
    grammar/
    vocabulary/
    functions/
```

---



## Immediate Execution Order

## Infrastructure

* [x] ContentRegistry
* [x] pack registry
* [x] taxonomy system
* [x] concept schema
* [x] concept registry with graph
* [x] lesson↔concept mapping
* [x] mastery tracking
* [x] curriculum production / CEFR blueprint
* [x] lesson quality standards
* [x] exercise templates
* [x] curriculum CLI commands
* [x] adaptive planner (mastery-aware, prereq enforcement, interleaving, fatigue, balancing)
* [x] difficulty calibration (tracking + adaptive recommendations)
* [x] prerequisite-aware planner
* [x] review prioritization
* [x] adaptive difficulty

---


## AI Systems

* [x] semantic validation
* [x] rewrite evaluation
* [x] translation evaluation
* [x] exercise generation

---


## Scaling Layer

* [x] analytics
* [x] author tooling
* [x] quality gates
* [x] publishing system



## ✅ Definition of Success

The system succeeds when:

* lessons are modular
* concepts are measurable
* planning is adaptive
* review is intelligent
* curriculum scales cleanly
* AI enhances rather than replaces pedagogy
* new packs can be installed safely
* learners receive the right challenge at the right time

At that point English OS stops being:

```txt
a CLI English project
```

and becomes:

```txt
an educational operating system
```


### Definition of Done for V2.0

V2.0 is done when:

- Content Registry provides O(1) lookups
- Concept Graph connects all lessons
- Curriculum covers A2-C2 with production quality
- Planner adapts to learner mastery
- AI validates open-ended exercises
- Resource system integrates external content
- Analytics track retention
- Authoring tools exist
- All tests pass

The system succeeds when:

- Lessons are modular
- Concepts are measurable
- Planning is adaptive
- Review is intelligent
- Curriculum scales cleanly
- AI enhances rather than replaces pedagogy
- New packs can be installed safely
- Learners receive the right challenge at the right time

---

### Critical Architectural Rules

#### NEVER

- Tie progress to lessons only
- Use free-form tags at scale
- Rely purely on string comparison
- Make AI responsible for pedagogy
- Scan disk repeatedly
- Allow uncontrolled metadata

#### ALWAYS

- Track concept mastery
- Validate curriculum structure
- Normalize taxonomy
- Separate deterministic vs AI logic
- Preserve modular pack architecture
- Treat lessons as concept containers

> The differentiator is NOT AI. The differentiator is concept architecture, curriculum intelligence, adaptive planning, educational systems design, and scalable content infrastructure.
